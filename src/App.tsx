import { BrowserRouter } from 'react-router-dom';
import { HomeFinanceProvider } from './context/HomeFinanceContext';
import { AppRoutes } from './routes/AppRoutes';

export function App() {
  return (
    <BrowserRouter>
      <HomeFinanceProvider>
        <AppRoutes />
      </HomeFinanceProvider>
    </BrowserRouter>
  );
}

export default App;
