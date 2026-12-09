import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { ApiError } from '@/api/errors';
import * as supportApi from '@/api/support';
import { Customer } from '@/api/types';
import { useAuth } from '@/auth/AuthContext';
import { pressTwiceBeforeCommit } from '@/testUtils/pressTwice';
import AccountTab from '../../app/(tabs)/paskyra';
import { AccountView, initials } from './AccountView';

// Ekrano elgesys su expo-router ir AuthContext mock'ais. Tai nėra tikros navigacijos ar telefono patikra.
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => false }),
  useFocusEffect: (effect: () => void) => jest.requireActual<typeof import('react')>('react').useEffect(effect, [effect]),
}));
jest.mock('@/auth/AuthContext');
jest.mock('@/api/support');

const signOut = jest.fn<Promise<void>, []>();
const updateProfile = jest.fn<Promise<void>, [import('@/api/types').ProfileUpdate]>();
const refreshCustomer = jest.fn<Promise<void>, []>();

const CUSTOMER: Customer = {
  kliento_id: 7,
  vardas: 'Jonas',
  pavarde: 'Jonaitis',
  el_pastas: 'jonas@example.com',
  telefono_nr: '+37061234567',
  gimimo_data: '1995-01-01',
  registracijos_data: '2026-11-19T10:15:00',
};

const CUSTOMER_B: Customer = {
  ...CUSTOMER,
  kliento_id: 8,
  vardas: 'Ona',
  pavarde: 'Onaitė',
  el_pastas: 'ona@example.com',
};

function mockAuth(customer: Customer | null) {
  jest.mocked(useAuth).mockReturnValue({
    status: 'signedIn',
    notice: null,
    customer,
    signOut,
    refreshCustomer,
    updateProfile,
  } as unknown as ReturnType<typeof useAuth>);
}

function deferred<T = void>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

beforeEach(() => {
  updateProfile.mockReset().mockResolvedValue(undefined);
  signOut.mockReset().mockResolvedValue(undefined);
  refreshCustomer.mockReset().mockResolvedValue(undefined);
  jest.mocked(supportApi.fetchConversations).mockReset().mockResolvedValue([]);
});

describe('initials', () => {
  it('pirmosios vardo ir pavardės raidės', () => {
    expect(initials('jonas', ' Jonaitis')).toBe('JJ');
    expect(initials('Šarūnas', '')).toBe('Š');
  });
});

describe('AccountView', () => {
  it('rodo antraštę „Paskyra“, didelį avatarą su vardu ir kliento duomenis', async () => {
    mockAuth(CUSTOMER);
    await render(<AccountView />);
    expect(screen.getByRole('header', { name: 'Paskyra' })).toBeTruthy();
    expect(screen.getByText('JJ', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByTestId('account-name')).toHaveTextContent('Jonas Jonaitis');
    expect(screen.getByLabelText('El. paštas: jonas@example.com')).toBeTruthy();
    expect(screen.getByLabelText('Telefonas: +37061234567')).toBeTruthy();
    expect(screen.getByText('AutoRent klientas')).toBeTruthy();
    expect(screen.getByLabelText('Klientas nuo: 2026 m. lapkričio 19 d.')).toBeTruthy();
    expect(screen.getByText('2026 m. lapkričio 19 d.')).toBeTruthy();
    expect(refreshCustomer).not.toHaveBeenCalled();
  });

  it('paskyroje nėra pašto dėžutės ir rezervacijų – jos turi savo skirtukus', async () => {
    mockAuth(CUSTOMER);
    await render(<AccountTab />);
    expect(screen.getByTestId('account-profile')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Pašto dėžutė' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Rezervacijos' })).toBeNull();
    expect(supportApi.fetchConversations).not.toHaveBeenCalled();
  });

  it('gimimo datos nerodo (jos ekrane nereikia)', async () => {
    mockAuth(CUSTOMER);
    await render(<AccountView />);
    expect(screen.queryByText(/1995/)).toBeNull();
  });

});

describe('AccountView – profilis be customer', () => {
  it('kol profilis kraunamas, rodomas krovimas, o ne klaida', async () => {
    const pending = deferred();
    refreshCustomer.mockReturnValue(pending.promise);
    mockAuth(null);
    await render(<AccountView />);
    expect(refreshCustomer).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('loading-view')).toBeTruthy();
    expect(screen.queryByTestId('error-view')).toBeNull();
    await act(async () => {
      pending.resolve();
    });
  });

  it('nepavykus rodo lietuvišką klaidą; pakartojus vėl kraunama, o atsijungti galima', async () => {
    refreshCustomer.mockRejectedValueOnce(new Error('ryšys'));
    mockAuth(null);
    await render(<AccountView />);
    await waitFor(() => expect(screen.getByText('Profilio duomenų užkrauti nepavyko.')).toBeTruthy());
    expect(screen.getByRole('button', { name: 'Atsijungti' })).toBeTruthy();

    const retry = deferred();
    refreshCustomer.mockReturnValueOnce(retry.promise);
    await fireEvent.press(screen.getByRole('button', { name: 'Bandyti dar kartą' }));
    expect(refreshCustomer).toHaveBeenCalledTimes(2);
    expect(screen.getByTestId('loading-view')).toBeTruthy();
    await act(async () => {
      retry.resolve();
    });
  });

  it('dvigubas „Bandyti dar kartą“ siunčia vieną profilio užklausą', async () => {
    refreshCustomer.mockRejectedValueOnce(new Error('ryšys'));
    mockAuth(null);
    await render(<AccountView />);
    await waitFor(() => expect(screen.getByTestId('retry-button')).toBeTruthy());

    const retry = deferred();
    refreshCustomer.mockReturnValueOnce(retry.promise);
    await pressTwiceBeforeCommit('retry-button');
    expect(refreshCustomer).toHaveBeenCalledTimes(2);
    await act(async () => {
      retry.resolve();
    });
  });
});

describe('AccountView – atsijungimas', () => {
  it('atsijungimo mygtukas kviečia signOut', async () => {
    mockAuth(CUSTOMER);
    await render(<AccountView />);
    await fireEvent.press(screen.getByRole('button', { name: 'Atsijungti' }));
    expect(signOut).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('account-logout-error')).toBeNull();
  });

  it('kol atsijungiama, mygtukas užimtas, o dvigubas paspaudimas signOut kviečia vieną kartą', async () => {
    const pending = deferred();
    signOut.mockReturnValue(pending.promise);
    mockAuth(CUSTOMER);
    await render(<AccountView />);

    await pressTwiceBeforeCommit('account-logout');
    expect(signOut).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('account-logout')).toBeDisabled();

    await act(async () => {
      pending.resolve();
    });
  });

  it('nepavykęs atsijungimas rodomas kaip klaida, ne kaip sėkmė, ir leidžia bandyti dar kartą', async () => {
    signOut.mockRejectedValueOnce(new Error('Nepavyko ištrinti'));
    mockAuth(CUSTOMER);
    await render(<AccountView />);

    await fireEvent.press(screen.getByRole('button', { name: 'Atsijungti' }));
    await waitFor(() => expect(screen.getByTestId('account-logout-error')).toHaveTextContent('Atsijungti nepavyko. Bandykite dar kartą.'));
    // Profilis lieka – sesija nepakeista.
    expect(screen.getByTestId('account-profile')).toBeTruthy();
    expect(screen.getByTestId('account-logout')).not.toBeDisabled();

    await fireEvent.press(screen.getByRole('button', { name: 'Atsijungti' }));
    expect(signOut).toHaveBeenCalledTimes(2);
    await waitFor(() => expect(screen.queryByTestId('account-logout-error')).toBeNull());
  });
});

describe('paskyros skirtukas – kliento tapatybė', () => {
  it('pasikeitus klientui rodomi tik naujo kliento duomenys', async () => {
    mockAuth(CUSTOMER);
    const { rerender } = await render(<AccountTab />);
    expect(screen.getByTestId('account-name')).toHaveTextContent('Jonas Jonaitis');

    mockAuth(CUSTOMER_B);
    await rerender(<AccountTab />);
    expect(screen.getByLabelText(/El\. paštas: ona@example\.com/)).toBeTruthy();
    expect(screen.queryByLabelText(/jonas@example\.com/)).toBeNull();
  });


  it('atkurta sesija be profilio: kol profilis kraunamas – krovimas, atėjus – kliento duomenys', async () => {
    const pending = deferred();
    refreshCustomer.mockReturnValue(pending.promise);
    mockAuth(null);
    const { rerender } = await render(<AccountTab />);
    expect(screen.getByTestId('loading-view')).toBeTruthy();

    mockAuth(CUSTOMER);
    await act(async () => {
      pending.resolve();
    });
    await rerender(<AccountTab />);
    expect(screen.getByTestId('account-name')).toHaveTextContent('Jonas Jonaitis');
    expect(screen.queryByTestId('error-view')).toBeNull();
  });
});


describe('profilio redagavimas', () => {
  async function edit() {
    mockAuth(CUSTOMER);
    await render(<AccountView />);
    await fireEvent.press(screen.getByRole('button', { name: 'Redaguoti profilį' }));
  }

  it('išsaugo keturis laukus, palieka el. paštą skaitomą ir užveria formą', async () => {
    await edit();
    expect(screen.getByLabelText('El. paštas: jonas@example.com')).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId('profile-vardas'), '  Mantas  ');
    await fireEvent.press(screen.getByRole('button', { name: 'Išsaugoti profilį' }));
    expect(updateProfile).toHaveBeenCalledWith({
      vardas: 'Mantas', pavarde: 'Jonaitis', telefono_nr: '+37061234567', gimimo_data: '1995-01-01',
    });
    expect(screen.queryByTestId('profile-vardas')).toBeNull();
  });

  it('serverio klaidos atveju išsaugo įvestį ir parodo klaidą', async () => {
    updateProfile.mockRejectedValueOnce(new ApiError('validation', 422, 'Telefonas netinkamas.'));
    await edit();
    await fireEvent.changeText(screen.getByTestId('profile-telefono_nr'), '+37061112233');
    await fireEvent.press(screen.getByRole('button', { name: 'Išsaugoti profilį' }));
    expect(screen.getByText('Telefonas netinkamas.')).toBeTruthy();
    expect(screen.getByTestId('profile-telefono_nr')).toHaveProp('value', '+37061112233');
  });

  it('netinkamos gimimo datos ir telefono serveriui nesiunčia', async () => {
    await edit();
    await fireEvent.changeText(screen.getByTestId('profile-gimimo_data'), '1995-02-30');
    await fireEvent.changeText(screen.getByTestId('profile-telefono_nr'), '123');
    await fireEvent.press(screen.getByRole('button', { name: 'Išsaugoti profilį' }));
    expect(updateProfile).not.toHaveBeenCalled();
    expect(screen.getByTestId('profile-gimimo_data')).toHaveProp('accessibilityHint', expect.any(String));
    expect(screen.getByTestId('profile-telefono_nr')).toHaveProp('accessibilityHint', expect.any(String));
  });
});
