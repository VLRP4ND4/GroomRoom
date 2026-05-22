import { FormEvent, useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { api } from '../api';
import { Button } from '../components/Button';
import { useAuth } from '../context/AuthContext';
import type { GroomRequest, RequestStatus } from '../types';

export function Admin() {
  const { user, token } = useAuth();
  const [requests, setRequests] = useState<GroomRequest[]>([]);
  const [message, setMessage] = useState('');
  const [statusById, setStatusById] = useState<Record<number, RequestStatus>>({});
  const [fileById, setFileById] = useState<Record<number, File | null>>({});

  const load = async () => {
    if (!token) return;
    const data = await api.adminRequests(token);
    setRequests(data);
  };
  useEffect(() => { load().catch(() => setMessage('Не удалось загрузить заявки')); }, [token]);

  if (!user || user.role !== 'admin' || !token) return <Navigate to="/" replace />;

  const nextOptions = (status: RequestStatus) => {
    if (status === 'Новая') return ['Обработка данных'] as RequestStatus[];
    if (status === 'Обработка данных') return ['Услуга оказана'] as RequestStatus[];
    return [] as RequestStatus[];
  };

  const submit = async (e: FormEvent, item: GroomRequest) => {
    e.preventDefault();
    setMessage('');
    const status = statusById[item.id] || nextOptions(item.status)[0];
    const formData = new FormData();
    formData.append('status', status);
    const photo = fileById[item.id];
    if (photo) formData.append('resultPhoto', photo);
    try {
      const updated = await api.changeStatus(token, item.id, formData);
      setRequests(requests.map((request) => request.id === updated.id ? updated : request));
      setMessage('Статус заявки обновлен');
    } catch (error) {
      setMessage((error as Error).message);
    }
  };

  return (
    <main className="page-shell">
      <section className="section-head">
        <p className="eyebrow">Панель администратора</p>
        <h1>Смена статусов заявок</h1>
        <p className="text-muted">Новая → Обработка данных → Услуга оказана. Для финального статуса обязательно фото результата.</p>
      </section>
      {message && <p className={message.includes('обновлен') ? 'success-text' : 'error-text'}>{message}</p>}
      <section className="admin-list">
        {requests.map((item) => {
          const options = nextOptions(item.status);
          const selected = statusById[item.id] || options[0];
          return (
            <article className="admin-card fade-in" key={item.id}>
              <img src={item.resultPhoto || item.photo} alt={item.petName} />
              <div>
                <h3 className="test-t-name">{item.petName}</h3>
                <p className="badge test-t-status">{item.status}</p>
              </div>
              {options.length > 0 ? (
                <form className="admin-form" onSubmit={(e) => submit(e, item)}>
                  <select className="input test-s-status" value={selected} onChange={(e) => setStatusById({ ...statusById, [item.id]: e.target.value as RequestStatus })}>
                    {options.map((value) => <option key={value} value={value}>{value}</option>)}
                  </select>
                  {selected === 'Услуга оказана' && (
                    <input className="input test-c-photo test-с-photo" type="file" accept="image/jpeg,image/bmp" onChange={(e) => setFileById({ ...fileById, [item.id]: e.target.files?.[0] || null })} />
                  )}
                  <Button className="test-b-change" type="submit">Сменить статус</Button>
                </form>
              ) : <p className="text-muted">Финальный статус</p>}
            </article>
          );
        })}
      </section>
    </main>
  );
}
