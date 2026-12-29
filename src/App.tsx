import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { HomeFinanceProvider } from './context/HomeFinanceContext';
import { AppRoutes } from './routes/AppRoutes';

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <HomeFinanceProvider>
          <AppRoutes />
        </HomeFinanceProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
