import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from './Button';

export function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="site-header">
      <Link className="brand" to="/">
        <img className="test-t-logo" src="/logo/logo_groom.png" alt="GroomRoom logo" />
        <span>GroomRoom</span>
      </Link>
      <nav className="nav">
        <NavLink to="/">Главная</NavLink>
        {user?.role === 'user' && <NavLink to="/cabinet">Мой кабинет</NavLink>}
        {user?.role === 'admin' && <NavLink to="/admin">Админ-панель</NavLink>}
        {user && (
          <Button variant="ghost" className="test-b-logout" onClick={handleLogout}>Выход</Button>
        )}
      </nav>
    </header>
  );
}
