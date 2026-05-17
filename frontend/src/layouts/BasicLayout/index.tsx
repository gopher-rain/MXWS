import { Outlet } from 'react-router-dom';
import { Header } from './Header';

export function BasicLayout() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-[#0d0d1a] dark:to-[#151528] pt-16">
      <Header />
      <main className="px-8 py-6">
        <Outlet />
      </main>
    </div>
  );
}