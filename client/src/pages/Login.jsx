import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';

export default function Login() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (isRegister) await register(form.name, form.email, form.password);
      else await login(form.email, form.password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
    }
  };

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  return (
    <div className="card">
      <h2>{isRegister ? 'Create account' : 'Login'}</h2>
      <form onSubmit={submit}>
        {isRegister && <input name="name" placeholder="Name" onChange={change} required />}
        <input name="email" type="email" placeholder="Email" onChange={change} required />
        <input name="password" type="password" placeholder="Password" onChange={change} required />
        {error && <p className="error">{error}</p>}
        <button type="submit">{isRegister ? 'Register' : 'Login'}</button>
      </form>
      <p onClick={() => setIsRegister(!isRegister)} className="link">
        {isRegister ? 'Have an account? Login' : 'New here? Register'}
      </p>
    </div>
  );
}