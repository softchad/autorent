import { resolveApiUrl, resolveDemoUserLocation } from './env';

describe('resolveApiUrl', () => {
  it('kūrimo režime be reikšmės grąžina emuliatoriaus adresą', () => {
    expect(resolveApiUrl(undefined, false)).toBe(
      'http://10.0.2.2:8000',
    );
  });

  it('nuima tarpus ir pasvirus brūkšnius gale', () => {
    expect(
      resolveApiUrl('  http://192.168.1.10:8000// ', false),
    ).toBe('http://192.168.1.10:8000');
  });

  it('production režime atmeta http adresą', () => {
    expect(() =>
      resolveApiUrl('http://api.autorent.lt', true),
    ).toThrow('https://');
  });

  it('production režime http leidžiamas tik aiškiai įjungus demonstracijai', () => {
    expect(
      resolveApiUrl('http://10.0.2.2:8000', true, true),
    ).toBe('http://10.0.2.2:8000');
    expect(() =>
      resolveApiUrl('http://10.0.2.2:8000', true, false),
    ).toThrow('https://');
  });

  it('demonstracijos vėliava neatleidžia nuo nurodyto adreso ir protokolo', () => {
    expect(() => resolveApiUrl('', true, true)).toThrow('EXPO_PUBLIC_API_URL');
    expect(() => resolveApiUrl('10.0.2.2:8000', true, true)).toThrow('http://');
  });

  it('production režime priima https adresą', () => {
    expect(
      resolveApiUrl('https://api.autorent.lt/', true),
    ).toBe('https://api.autorent.lt');
  });

  it('production režime reikalauja nurodyto adreso', () => {
    expect(() => resolveApiUrl('', true)).toThrow(
      'EXPO_PUBLIC_API_URL',
    );
  });

  it('atmeta adresą be protokolo', () => {
    expect(() =>
      resolveApiUrl('api.autorent.lt', false),
    ).toThrow('http://');
  });
});

describe('resolveDemoUserLocation', () => {
  it('priima „platuma,ilguma“ su tarpais', () => {
    expect(resolveDemoUserLocation(' 54.6887222, 25.2617222 ')).toEqual({ lat: 54.6887222, lng: 25.2617222 });
  });

  it('nenustatyta ar netinkama reikšmė reiškia tikrą GPS', () => {
    expect(resolveDemoUserLocation(undefined)).toBeNull();
    expect(resolveDemoUserLocation('')).toBeNull();
    expect(resolveDemoUserLocation('54.68')).toBeNull();
    expect(resolveDemoUserLocation('abc,25')).toBeNull();
    expect(resolveDemoUserLocation('91,25')).toBeNull();
    expect(resolveDemoUserLocation('54,181')).toBeNull();
    expect(resolveDemoUserLocation('1,2,3')).toBeNull();
  });
});
