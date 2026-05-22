import { FormEvent, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { RequestCard } from '../components/RequestCard';
import { Text } from '../components/Text';
import type { ApiErrors, GroomRequest } from '../types';
import celebrityImage from "../assets/celebrity.jpg";

export function Home() {
  const [completed, setCompleted] = useState<GroomRequest[]>([]);
  const [loginForm, setLoginForm] = useState({ login: '', password: '' });
  const [regForm, setRegForm] = useState({ fio: '', login: '', email: '', password: '', password2: '', agree: false });
  const [loginErrors, setLoginErrors] = useState<ApiErrors>({});
  const [regErrors, setRegErrors] = useState<ApiErrors>({});
  const [message, setMessage] = useState('');
  const { user, setSession } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    api.completed().then(setCompleted).catch(() => setMessage('Не удалось загрузить последние работы'));
  }, []);

  const afterAuth = (role: string) => navigate(role === 'admin' ? '/admin' : '/cabinet');

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setLoginErrors({});
    try {
      const data = await api.login(loginForm);
      setSession(data.user, data.token);
      afterAuth(data.user.role);
    } catch (error) {
      const apiError = error as Error & { errors?: ApiErrors };
      setLoginErrors(apiError.errors || { common: apiError.message });
    }
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setRegErrors({});
    try {
      const data = await api.register(regForm);
      setSession(data.user, data.token);
      navigate('/cabinet');
    } catch (error) {
      const apiError = error as Error & { errors?: ApiErrors };
      setRegErrors(apiError.errors || { common: apiError.message });
    }
  };

  return (
    <main>
      <section className="hero">
        <div className="hero-text fade-in">
          <p className="eyebrow">Красота и комфорт питомцев</p>
          <h1>GroomRoom — современный сервис записи на груминг</h1>
          <Text muted>Загрузите фото питомца, создайте заявку и отслеживайте статус обработки прямо в личном кабинете.</Text>
          {user && <Button onClick={() => afterAuth(user.role)}>Перейти в кабинет</Button>}
        </div>
        <div className="hero-card hero-image-card fade-in-delay">
          <img src={celebrityImage} alt="GroomRoom dog" />
        </div>
      </section>

      <section className="grid-two auth-section" id="auth">
        <form className="panel" onSubmit={handleLogin} noValidate>
          <h2>Вход</h2>
          <Input label="Логин" className="test-2-i-login" errorClassName="test-2-e-login" error={loginErrors.login} value={loginForm.login} onChange={(e) => setLoginForm({ ...loginForm, login: e.target.value })} />
          <Input label="Пароль" type="password" className="test-2-i-pass" errorClassName="test-2-e-pass" error={loginErrors.password} value={loginForm.password} onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })} />
          <small className="error-text">{loginErrors.common || ''}</small>
          <Button className="test-2-b-log" type="submit">Войти</Button>
          <p className="hint">Администратор: login <b>admin</b>, password <b>grooming</b></p>
        </form>

        <form className="panel" onSubmit={handleRegister} noValidate>
          <h2>Регистрация</h2>
          <Input label="ФИО" className="test-1-i-fio" errorClassName="test-1-e-fio" error={regErrors.fio} value={regForm.fio} onChange={(e) => setRegForm({ ...regForm, fio: e.target.value })} />
          <Input label="Логин" className="test-1-i-login" errorClassName="test-1-e-login" error={regErrors.login} value={regForm.login} onChange={(e) => setRegForm({ ...regForm, login: e.target.value })} />
          <Input label="Email" type="email" className="test-1-i-email" errorClassName="test-1-e-email" error={regErrors.email} value={regForm.email} onChange={(e) => setRegForm({ ...regForm, email: e.target.value })} />
          <Input label="Пароль" type="password" className="test-1-i-pass" errorClassName="test-1-e-pass" error={regErrors.password} value={regForm.password} onChange={(e) => setRegForm({ ...regForm, password: e.target.value })} />
          <Input label="Повтор пароля" type="password" className="test-1-i-pass2" errorClassName="test-1-e-pass2" error={regErrors.password2} value={regForm.password2} onChange={(e) => setRegForm({ ...regForm, password2: e.target.value })} />
          <label className="agree-row">
            <input className="test-1-i-agree" type="checkbox" checked={regForm.agree} onChange={(e) => setRegForm({ ...regForm, agree: e.target.checked })} />
            <span>Согласие на обработку персональных данных</span>
          </label>
          <small className="error-text test-1-e-agree">{regErrors.agree || ''}</small>
          <Button className="test-1-b-reg" type="submit">Зарегистрироваться</Button>
        </form>
      </section>

      <section className="works-section">
        <div className="section-head">
          <p className="eyebrow">Галерея результатов</p>
          <h2>Последние оказанные услуги</h2>
          <Text muted>На главной показывается не больше 4 последних заявок со статусом «Услуга оказана».</Text>
        </div>
        {message && <p className="error-text">{message}</p>}
        <div className="request-grid public-grid">
          {completed.map((item) => <RequestCard key={item.id} request={item} />)}
        </div>
      </section>
    </main>
  );
}
