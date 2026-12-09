import { fireEvent, render, screen } from '@testing-library/react-native';

import LoginScreen from '../src/screens/LoginScreen';
import { ApiError } from '../src/services/ApiService';

const mockSignInDemo = jest.fn();
jest.mock('../src/context/AuthContext', () => ({ useAuth: () => ({ signIn: jest.fn(), signInDemo: mockSignInDemo }) }));

const navigation = { canGoBack: () => true, goBack: jest.fn() };

beforeEach(() => jest.clearAllMocks());

test('a demo account signs in with one tap, by username only', async () => {
  mockSignInDemo.mockResolvedValue({});
  await render(<LoginScreen navigation={navigation} />);
  await fireEvent.press(screen.getByLabelText('Masuk sebagai Petugas Simulasi C'));
  expect(mockSignInDemo).toHaveBeenCalledWith('petugas3');
  expect(navigation.goBack).toHaveBeenCalled();
});

test('demo mode off on the server points to the password form', async () => {
  mockSignInDemo.mockRejectedValue(new ApiError(404, 'NOT_FOUND', 'Tidak ditemukan.', false));
  await render(<LoginScreen navigation={navigation} />);
  await fireEvent.press(screen.getByLabelText('Masuk sebagai Warga Fiktif Satu'));
  expect(await screen.findByText(/Masuk cepat belum dinyalakan di server/)).toBeTruthy();
  expect(navigation.goBack).not.toHaveBeenCalled();
});
