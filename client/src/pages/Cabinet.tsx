import { FormEvent, useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { api } from '../api';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { RequestCard } from '../components/RequestCard';
import { useAuth } from '../context/AuthContext';
import type { ApiErrors, GroomRequest } from '../types';

export function Cabinet() {
  const { user, token } = useAuth();
  const [requests, setRequests] = useState<GroomRequest[]>([]);
  const [petName, setPetName] = useState('');
  const [photo, setPhoto] = useState<File | null>(null);
  const [errors, setErrors] = useState<ApiErrors>({});
  const [notice, setNotice] = useState('');

  const load = async () => {
    if (!token) return;
    const data = await api.myRequests(token);
    setRequests(data);
  };

  useEffect(() => { load().catch(() => setNotice('Не удалось загрузить заявки')); }, [token]);

  if (!user || user.role !== 'user' || !token) return <Navigate to="/" replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErrors({});
    setNotice('');
    const formData = new FormData();
    formData.append('petName', petName);
    if (photo) formData.append('photo', photo);
    try {
      const created = await api.createRequest(token, formData);
      setRequests([created, ...requests]);
      setPetName('');
      setPhoto(null);
      setNotice('Заявка создана со статусом «Новая»');
      const input = document.querySelector<HTMLInputElement>('.test-c-photo');
      if (input) input.value = '';
    } catch (error) {
      const apiError = error as Error & { errors?: ApiErrors };
      setErrors(apiError.errors || { common: apiError.message });
    }
  };

  const remove = async (id: number) => {
    await api.deleteRequest(token, id);
    setRequests(requests.filter((item) => item.id !== id));
  };

  return (
    <main className="page-shell cabinet-page">
      <section className="section-head">
        <p className="eyebrow">Личный кабинет</p>
        <h1>Здравствуйте, {user.fio}</h1>
        <p className="text-muted">Создавайте заявки и отслеживайте статус записи на груминг.</p>
      </section>

      <section className="grid-two">
        <form className="panel sticky-panel" onSubmit={submit} noValidate>
          <h2>Новая заявка</h2>
          <Input label="Кличка домашнего животного" className="test-i-name" error={errors.petName} value={petName} onChange={(e) => setPetName(e.target.value)} />
          <label className="field">
            <span>Фото питомца jpeg/bmp до 2 Мб</span>
            <input className="input test-c-photo" type="file" accept="image/jpeg,image/bmp" onChange={(e) => setPhoto(e.target.files?.[0] || null)} />
            <small className="error-text">{errors.photo || ''}</small>
          </label>
          <small className="error-text">{errors.common || ''}</small>
          <Button className="test-b-new" type="submit">Создать заявку</Button>
          {notice && <p className="success-text">{notice}</p>}
        </form>

        <div>
          <h2>Мои заявки</h2>
          <div className="request-list">
            {requests.length === 0 && <p className="empty">Пока нет заявок. Создайте первую запись.</p>}
            {requests.map((item) => <RequestCard key={item.id} request={item} onRemove={remove} />)}
          </div>
        </div>
      </section>
    </main>
  );
}
