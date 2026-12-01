// The "box" that holds login info. The provider fills it, screens read it
// with the useAuth() hook (see hooks/useAuth.js).
import { createContext } from 'react';

export const AuthContext = createContext(null);
