import express from 'express';
import cors from 'cors';
import multer from 'multer';
import path from 'path';
import fs from 'fs/promises';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
const port = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'groomroom-dev-secret';

const usersFile = path.join(__dirname, 'data', 'users.json');
const requestsFile = path.join(__dirname, 'data', 'requests.json');
const uploadsDir = path.join(__dirname, 'uploads');

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(uploadsDir));
app.use('/logo', express.static(path.join(__dirname, 'logo')));

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const safeExt = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${safeExt}`);
  }
});

const fileFilter = (_req, file, cb) => {
  const allowed = ['image/jpeg', 'image/bmp', 'image/x-ms-bmp'];
  cb(null, allowed.includes(file.mimetype));
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 2 * 1024 * 1024 }
});

async function readJson(file) {
  const text = await fs.readFile(file, 'utf-8');
  return JSON.parse(text);
}
async function writeJson(file, data) {
  await fs.writeFile(file, JSON.stringify(data, null, 2), 'utf-8');
}
function publicUser(user) {
  return { id: user.id, fio: user.fio, login: user.login, email: user.email, role: user.role };
}
function createToken(user) {
  return jwt.sign(publicUser(user), JWT_SECRET, { expiresIn: '7d' });
}
function auth(requiredRole = null) {
  return (req, res, next) => {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return res.status(401).json({ message: 'Требуется авторизация' });
    try {
      const user = jwt.verify(token, JWT_SECRET);
      if (requiredRole && user.role !== requiredRole) {
        return res.status(403).json({ message: 'Недостаточно прав' });
      }
      req.user = user;
      next();
    } catch {
      return res.status(401).json({ message: 'Сессия истекла, войдите снова' });
    }
  };
}

function validateRegistration(body, users) {
  const errors = {};
  const fio = String(body.fio || '').trim();
  const login = String(body.login || '').trim();
  const email = String(body.email || '').trim();
  const password = String(body.password || '');
  const password2 = String(body.password2 || '');
  const agree = body.agree === true || body.agree === 'true';

  if (!fio) errors.fio = 'Введите ФИО';
  else if (!/^[А-Яа-яЁё\s]+$/.test(fio)) errors.fio = 'ФИО должно содержать только кириллицу и пробелы';
  if (!login) errors.login = 'Введите логин';
  else if (!/^[A-Za-z-]+$/.test(login)) errors.login = 'Логин: только латиница и дефис';
  else if (users.some((u) => u.login.toLowerCase() === login.toLowerCase())) errors.login = 'Такой логин уже занят';
  if (!email) errors.email = 'Введите email';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Некорректный email';
  if (!password) errors.password = 'Введите пароль';
  else if (password.length < 4) errors.password = 'Пароль должен быть не короче 4 символов';
  if (!password2) errors.password2 = 'Повторите пароль';
  else if (password !== password2) errors.password2 = 'Пароли не совпадают';
  if (!agree) errors.agree = 'Необходимо согласие на обработку персональных данных';
  return { errors, values: { fio, login, email, password } };
}

app.get('/api/health', (_req, res) => res.json({ status: 'ok', title: 'GroomRoom API' }));

app.post('/api/register', async (req, res) => {
  const users = await readJson(usersFile);
  const { errors, values } = validateRegistration(req.body, users);
  if (Object.keys(errors).length > 0) return res.status(400).json({ errors });
  const user = {
    id: Date.now(),
    fio: values.fio,
    login: values.login,
    email: values.email,
    passwordHash: await bcrypt.hash(values.password, 10),
    role: 'user'
  };
  users.push(user);
  await writeJson(usersFile, users);
  res.status(201).json({ user: publicUser(user), token: createToken(user) });
});

app.post('/api/login', async (req, res) => {
  const login = String(req.body.login || '').trim();
  const password = String(req.body.password || '');
  const errors = {};
  if (!login) errors.login = 'Введите логин';
  if (!password) errors.password = 'Введите пароль';
  if (Object.keys(errors).length > 0) return res.status(400).json({ errors });
  const users = await readJson(usersFile);
  const user = users.find((u) => u.login === login);
  const ok = user ? (String(user.passwordHash).startsWith('$2') ? await bcrypt.compare(password, user.passwordHash) : user.passwordHash === password) : false;
  if (!ok) return res.status(401).json({ errors: { common: 'Неверный логин или пароль' } });
  res.json({ user: publicUser(user), token: createToken(user) });
});

app.get('/api/me', auth(), (req, res) => res.json({ user: req.user }));

app.get('/api/completed', async (_req, res) => {
  const requests = await readJson(requestsFile);
  const completed = requests
    .filter((item) => item.status === 'Услуга оказана')
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 4);
  res.json(completed);
});

app.get('/api/requests/my', auth(), async (req, res) => {
  const requests = await readJson(requestsFile);
  res.json(requests.filter((item) => item.userId === req.user.id).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
});

app.post('/api/requests', auth(), upload.single('photo'), async (req, res) => {
  const errors = {};
  const petName = String(req.body.petName || '').trim();
  if (!petName) errors.petName = 'Введите кличку питомца';
  if (!req.file) errors.photo = 'Загрузите фото jpeg или bmp до 2 Мб';
  if (Object.keys(errors).length > 0) return res.status(400).json({ errors });
  const requests = await readJson(requestsFile);
  const request = {
    id: Date.now(),
    userId: req.user.id,
    petName,
    photo: `/uploads/${req.file.filename}`,
    resultPhoto: '',
    status: 'Новая',
    createdAt: new Date().toISOString()
  };
  requests.push(request);
  await writeJson(requestsFile, requests);
  res.status(201).json(request);
});

app.delete('/api/requests/:id', auth(), async (req, res) => {
  const id = Number(req.params.id);
  const requests = await readJson(requestsFile);
  const request = requests.find((item) => item.id === id);
  if (!request || request.userId !== req.user.id) return res.status(404).json({ message: 'Заявка не найдена' });
  if (request.status !== 'Новая') return res.status(400).json({ message: 'Можно удалить только заявку со статусом «Новая»' });
  await writeJson(requestsFile, requests.filter((item) => item.id !== id));
  res.json({ ok: true });
});

app.get('/api/admin/requests', auth('admin'), async (_req, res) => {
  const requests = await readJson(requestsFile);
  res.json(requests.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
});

app.patch('/api/admin/requests/:id/status', auth('admin'), upload.single('resultPhoto'), async (req, res) => {
  const id = Number(req.params.id);
  const nextStatus = String(req.body.status || '');
  const requests = await readJson(requestsFile);
  const request = requests.find((item) => item.id === id);
  if (!request) return res.status(404).json({ message: 'Заявка не найдена' });
  if (request.status === 'Услуга оказана') return res.status(400).json({ message: 'Финальный статус нельзя изменить' });
  if (request.status === 'Новая' && nextStatus !== 'Обработка данных') {
    return res.status(400).json({ message: 'Заявку со статусом «Новая» можно перевести только в «Обработка данных»' });
  }
  if (request.status === 'Обработка данных') {
    if (nextStatus !== 'Услуга оказана') return res.status(400).json({ message: 'Следующий статус: «Услуга оказана»' });
    if (!req.file) return res.status(400).json({ message: 'Прикрепите фото результата' });
    request.resultPhoto = `/uploads/${req.file.filename}`;
  }
  request.status = nextStatus;
  await writeJson(requestsFile, requests);
  res.json(request);
});

app.listen(port, () => console.log(`Server is running at http://localhost:${port}`));
