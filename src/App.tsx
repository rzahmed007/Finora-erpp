import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { HomeFinanceProvider } from './context/HomeFinanceContext';
import { RelativesProvider } from './context/RelativesContext';
import { AppRoutes } from './routes/AppRoutes';

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <HomeFinanceProvider>
          <RelativesProvider>
            <AppRoutes />
          </RelativesProvider>
        </HomeFinanceProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
