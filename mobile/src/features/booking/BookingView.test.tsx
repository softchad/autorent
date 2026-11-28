import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as bookingApi from '@/api/booking';
import { makeCar } from '@/testUtils/fixtures';
import { ApiError } from '@/api/errors';
import { addDays, diffDays } from '@/utils/isoDate';
import { BookingView } from './BookingView';
import { CalendarDay } from './calendarLogic';
import { QUOTE_DEBOUNCE_MS } from './usePriceQuote';

jest.mock('@/api/booking');
const api = jest.mocked(bookingApi);

const RULES = { siandien: '2026-11-28', min_paru: 1, max_paru: 30, grazinimas_iki_val: 10, paemimas_nuo_val: 12, paemimas_iki_val: 18 };
const EXTRAS = [
  {
    kodas: 'pilna_apsauga',
    pavadinimas: 'Pilna apsauga',
    aprasymas: 'Papildomos apsaugos paslauga. Sąlygos nurodomos nuomos sutartyje.',
    kaina_parai: 12,
  },
];

function freeMonth(_carId: number, year: number, month: number) {
  const dienos: CalendarDay[] = [];
  const first = `${year}-${String(month).padStart(2, '0')}-01`;
  for (let day = first; day.slice(5, 7) === first.slice(5, 7); day = addDays(day, 1)) {
    const past = day < RULES.siandien;
    dienos.push({ data: day, busena: past ? 'praeitis' : 'laisva', galima_pradeti: !past, galima_baigti: day > RULES.siandien });
  }
  return Promise.resolve({ automobilio_id: 12, metai: year, menuo: month, siandien: RULES.siandien, dienos });
}

// Atsakymas atitinka užklausą: tas pats automobilis, datos, parų skaičius ir paslaugos.
function quoteFor(input: { carId: number; from: string; to: string; extras: string[] }, laisvas = true) {
  const days = diffDays(input.from, input.to);
  const lines = input.extras.map((kodas) => ({ kodas, pavadinimas: 'Pilna apsauga', kaina_parai: 12, suma: 12 * days }));
  const extrasTotal = lines.reduce((sum, line) => sum + line.suma, 0);
  return Promise.resolve({
    automobilio_id: input.carId, date_from: input.from, date_to: input.to, paru_skaicius: days, kaina_parai: 45,
    nuomos_suma: 45 * days, paslaugos: lines, paslaugu_suma: extrasTotal, viso: 45 * days + extrasTotal, laisvas,
  });
}

async function selectPeriod() {
  await waitFor(() => expect(screen.getByTestId('day-2026-11-28')).toBeTruthy());
  await fireEvent.press(screen.getByTestId('day-2026-11-28'));
  await fireEvent.press(screen.getByTestId('day-2026-11-30'));
  await act(async () => jest.advanceTimersByTime(QUOTE_DEBOUNCE_MS));
}

beforeEach(() => {
  jest.useFakeTimers();
  api.fetchCalendar.mockReset().mockImplementation(freeMonth);
  api.fetchQuote.mockReset().mockImplementation((input) => quoteFor(input));
  api.fetchAlternatives.mockReset().mockResolvedValue({
    automobilio_id: 12, date_from: '2026-11-28', date_to: '2026-11-30', laisvas: false,
    artimiausias_laikotarpis: { date_from: '2026-12-01', date_to: '2026-12-03' }, panasus_automobiliai: [],
  });
});
afterEach(() => jest.useRealTimers());

describe('BookingView', () => {
  it('shows alternatives for a rejected busy range without requesting its price', async () => {
    api.fetchCalendar.mockImplementation(async (...args) => {
      const month = await freeMonth(args[0], args[1], args[2]);
      return { ...month, dienos: month.dienos.map((day) => day.data === '2026-11-29'
        ? { ...day, busena: 'uzimta' as const, galima_pradeti: false } : day) };
    });
    const onDraftChange = jest.fn();
    const onChooseCar = jest.fn();
    api.fetchAlternatives.mockResolvedValue({
      automobilio_id: 12, date_from: '2026-11-28', date_to: '2026-11-30', laisvas: false,
      artimiausias_laikotarpis: { date_from: '2026-12-01', date_to: '2026-12-03' },
      panasus_automobiliai: [{ automobilis: makeCar({ automobilio_id: 99 }), balas: 6, priezastys: [] }],
    });
    await render(<BookingView car={makeCar()} rules={RULES} extras={[]} onDraftChange={onDraftChange} onChooseCar={onChooseCar} />);
    await selectPeriod();
    await waitFor(() => expect(screen.getByTestId('alternative-period')).toBeTruthy());
    expect(api.fetchAlternatives).toHaveBeenLastCalledWith(12, '2026-11-28', '2026-11-30', expect.anything());
    expect(api.fetchQuote).not.toHaveBeenCalled();
    expect(onDraftChange).toHaveBeenLastCalledWith(null, false);
    await fireEvent.press(screen.getByTestId('alternative-car-99'));
    expect(onChooseCar).toHaveBeenCalledWith(99, '2026-11-28', '2026-11-30');
    await fireEvent.press(screen.getByTestId('day-2026-11-28'));
    expect(screen.queryByTestId('booking-alternatives')).toBeNull();
    await fireEvent.press(screen.getByTestId('day-2026-11-30'));
    await waitFor(() => expect(screen.getByTestId('alternative-period')).toBeTruthy());
    await fireEvent.press(screen.getByTestId('alternative-period'));
    await act(async () => jest.advanceTimersByTime(QUOTE_DEBOUNCE_MS));
    expect(onDraftChange.mock.calls.at(-1)?.[1]).toBe(true);
    expect(api.fetchQuote.mock.calls.at(-1)?.[0]).toMatchObject({ from: '2026-12-01', to: '2026-12-03' });
  });

  it('requests a fresh price when the suggested period equals the current period', async () => {
    api.fetchQuote.mockImplementationOnce((input) => quoteFor(input, false));
    api.fetchAlternatives.mockResolvedValue({
      automobilio_id: 12, date_from: '2026-11-28', date_to: '2026-11-30', laisvas: true,
      artimiausias_laikotarpis: { date_from: '2026-11-28', date_to: '2026-11-30' }, panasus_automobiliai: [],
    });
    const onDraftChange = jest.fn();
    await render(<BookingView car={makeCar()} rules={RULES} extras={[]} onDraftChange={onDraftChange} />);
    await selectPeriod();
    await waitFor(() => expect(screen.getByTestId('alternative-period')).toBeTruthy());
    await fireEvent.press(screen.getByTestId('alternative-period'));
    expect(onDraftChange.mock.calls.at(-1)?.[1]).toBe(false);
    await act(async () => jest.advanceTimersByTime(QUOTE_DEBOUNCE_MS));
    expect(api.fetchQuote).toHaveBeenCalledTimes(2);
    expect(onDraftChange.mock.calls.at(-1)?.[1]).toBe(true);
    expect(screen.queryByTestId('not-free')).toBeNull();
  });

  it('applies suggested dates, keeps extras and pickup hour, and requests a new price', async () => {
    api.fetchQuote.mockImplementation((input) => quoteFor(input, input.from === '2026-12-01'));
    const onDraftChange = jest.fn();
    await render(<BookingView car={makeCar()} rules={RULES} extras={EXTRAS} onDraftChange={onDraftChange} />);
    await selectPeriod();
    await fireEvent.press(screen.getByRole('checkbox', { name: /Pilna apsauga/ }));
    await fireEvent.press(screen.getByRole('button', { name: '15:00' }));
    await act(async () => jest.advanceTimersByTime(QUOTE_DEBOUNCE_MS));
    await waitFor(() => expect(screen.getByTestId('alternative-period')).toBeTruthy());
    await fireEvent.press(screen.getByTestId('alternative-period'));
    expect(screen.queryByLabelText('Iš viso: 114,00 €')).toBeNull();
    expect(onDraftChange.mock.calls.at(-1)?.[1]).toBe(false);
    await act(async () => jest.advanceTimersByTime(QUOTE_DEBOUNCE_MS));
    expect(api.fetchQuote.mock.calls.at(-1)?.[0]).toEqual({ carId: 12, from: '2026-12-01', to: '2026-12-03', extras: ['pilna_apsauga'] });
    expect(onDraftChange).toHaveBeenLastCalledWith({ carId: 12, from: '2026-12-01', to: '2026-12-03', pickupHour: 15, extras: ['pilna_apsauga'] }, true);
    expect(screen.getByTestId('day-2026-12-01')).toBeTruthy();
    expect(screen.queryByTestId('booking-alternatives')).toBeNull();
  });

  it('pasirinkus laikotarpį parodo kainą ir praneša, kad galima tęsti', async () => {
    const onDraftChange = jest.fn();
    await render(<BookingView car={makeCar()} rules={RULES} extras={EXTRAS} onDraftChange={onDraftChange} />);
    expect(onDraftChange).toHaveBeenLastCalledWith(null, false);

    await selectPeriod();

    expect(screen.getByTestId('selected-period')).toHaveTextContent('Pasirinkta: lapkričio 28 d. – lapkričio 30 d. (2 paros)');
    expect(screen.getByLabelText('Iš viso: 90,00 €')).toBeTruthy();
    expect(onDraftChange).toHaveBeenLastCalledWith(
      { carId: 12, from: '2026-11-28', to: '2026-11-30', pickupHour: 12, extras: [] },
      true,
    );
  });

  it('pažymėjus paslaugą kaina perskaičiuojama serveryje', async () => {
    const onDraftChange = jest.fn();
    await render(<BookingView car={makeCar()} rules={RULES} extras={EXTRAS} onDraftChange={onDraftChange} />);
    await selectPeriod();

    await fireEvent.press(screen.getByRole('checkbox', { name: /Pilna apsauga/ }));
    // Kol nauja kaina neatėjo, tęsti negalima ir sena suma nerodoma.
    expect(onDraftChange.mock.calls.at(-1)?.[1]).toBe(false);
    expect(screen.queryByLabelText('Iš viso: 90,00 €')).toBeNull();

    await act(async () => jest.advanceTimersByTime(QUOTE_DEBOUNCE_MS));
    expect(screen.getByLabelText('Iš viso: 114,00 €')).toBeTruthy();
    expect(screen.getByTestId('price-change')).toHaveTextContent('Kaina padidėjo 24,00 €');
    expect(api.fetchQuote.mock.calls.at(-1)?.[0]).toMatchObject({ extras: ['pilna_apsauga'] });
  });

  it('paėmimo valanda patenka į juodraštį', async () => {
    const onDraftChange = jest.fn();
    await render(<BookingView car={makeCar()} rules={RULES} extras={[]} onDraftChange={onDraftChange} />);
    await selectPeriod();
    await fireEvent.press(screen.getByRole('button', { name: '15:00' }));
    expect(onDraftChange.mock.calls.at(-1)?.[0]).toMatchObject({ pickupHour: 15 });
  });

  it('jei serveris sako, kad automobilis užimtas – tęsti negalima', async () => {
    api.fetchQuote.mockImplementation((input) => quoteFor(input, false));
    const onDraftChange = jest.fn();
    await render(<BookingView car={makeCar()} rules={RULES} extras={[]} onDraftChange={onDraftChange} />);
    await selectPeriod();
    expect(screen.getByTestId('not-free')).toBeTruthy();
    expect(onDraftChange.mock.calls.at(-1)?.[1]).toBe(false);
  });

  it('nepavykus gauti kainos ją galima pakartoti, pasirinkimų ir kalendoriaus nekeičiant', async () => {
    api.fetchQuote.mockRejectedValueOnce(new ApiError('network'));
    const onDraftChange = jest.fn();
    await render(<BookingView car={makeCar()} rules={RULES} extras={EXTRAS} onDraftChange={onDraftChange} />);
    await selectPeriod();
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(onDraftChange.mock.calls.at(-1)?.[1]).toBe(false);
    const calendarCalls = api.fetchCalendar.mock.calls.length;

    await fireEvent.press(screen.getByTestId('price-retry'));
    await act(async () => jest.advanceTimersByTime(QUOTE_DEBOUNCE_MS));

    expect(api.fetchQuote).toHaveBeenCalledTimes(2);
    expect(api.fetchQuote.mock.calls[1][0]).toEqual({ carId: 12, from: '2026-11-28', to: '2026-11-30', extras: [] });
    expect(screen.getByLabelText('Iš viso: 90,00 €')).toBeTruthy();
    expect(screen.queryByTestId('price-retry')).toBeNull();
    expect(screen.getByTestId('selected-period')).toHaveTextContent('Pasirinkta: lapkričio 28 d. – lapkričio 30 d. (2 paros)');
    expect(api.fetchCalendar).toHaveBeenCalledTimes(calendarCalls);
    expect(onDraftChange.mock.calls.at(-1)?.[1]).toBe(true);
  });

  it('pasikeitus refreshKey perkraunama ir kaina, ir kalendorius', async () => {
    const props = { car: makeCar(), rules: RULES, extras: EXTRAS, onDraftChange: jest.fn() };
    const view = await render(<BookingView {...props} />);
    await selectPeriod();
    expect(api.fetchQuote).toHaveBeenCalledTimes(1);
    const calendarCalls = api.fetchCalendar.mock.calls.length;

    await view.rerender(<BookingView {...props} refreshKey={1} />);
    await act(async () => jest.advanceTimersByTime(QUOTE_DEBOUNCE_MS));

    expect(api.fetchQuote).toHaveBeenCalledTimes(2);
    expect(api.fetchCalendar.mock.calls.length).toBeGreaterThan(calendarCalls);
    expect(screen.getByTestId('selected-period')).toHaveTextContent('Pasirinkta: lapkričio 28 d. – lapkričio 30 d. (2 paros)');
    expect(screen.getByLabelText('Iš viso: 90,00 €')).toBeTruthy();
  });
});

describe('BookingView – šiandien praėjusios paėmimo valandos', () => {
  it('pasirinkus šiandieną praėjusios valandos pilkos, perbrauktos ir nepasirenkamos, parenkama artimiausia galima', async () => {
    const onDraftChange = jest.fn();
    await render(
      <BookingView car={makeCar()} rules={{ ...RULES, siandien_paemimas_nuo_val: 15 }} extras={EXTRAS} onDraftChange={onDraftChange} />,
    );
    await selectPeriod();

    for (const hour of [12, 13, 14]) {
      expect(screen.getByTestId(`pickup-hour-${hour}-passed`)).toBeTruthy();
      expect(screen.getByTestId(`pickup-hour-${hour}`)).toBeDisabled();
      expect(screen.getByLabelText(`${hour}:00, šiandien jau praėjo`)).toBeTruthy();
    }
    expect(screen.queryByTestId('pickup-hour-15-passed')).toBeNull();
    expect(screen.getByTestId('pickup-hour-15')).toBeSelected();
    expect(onDraftChange).toHaveBeenLastCalledWith(
      { carId: 12, from: '2026-11-28', to: '2026-11-30', pickupHour: 15, extras: [] },
      true,
    );

    await fireEvent.press(screen.getByTestId('pickup-hour-13'));
    expect(onDraftChange).toHaveBeenLastCalledWith(expect.objectContaining({ pickupHour: 15 }), true);
  });

  it('kitai dienai visos valandos galimos', async () => {
    await render(
      <BookingView car={makeCar()} rules={{ ...RULES, siandien_paemimas_nuo_val: 15 }} extras={EXTRAS} onDraftChange={jest.fn()} />,
    );
    await waitFor(() => expect(screen.getByTestId('day-2026-11-29')).toBeTruthy());
    await fireEvent.press(screen.getByTestId('day-2026-11-29'));
    await fireEvent.press(screen.getByTestId('day-2026-11-30'));
    expect(screen.queryByTestId('pickup-hour-12-passed')).toBeNull();
    expect(screen.getByTestId('pickup-hour-12')).toBeSelected();
  });
});
