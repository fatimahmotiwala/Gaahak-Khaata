import { useContext } from 'react';
import { AuthContext } from '../context/auth-context';

// Use inside any screen:  const { shop, logout } = useAuth();
export function useAuth() {
  return useContext(AuthContext);
}
