import { Routes, Route, Navigate, Link } from 'react-router-dom';
import { useAuth } from './AuthContext';
import Login from './pages/Login';
import Feed from './pages/Feed';
import Profile from './pages/Profile';

function Protected({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <p>Loading...</p>;
  return user ? children : <Navigate to="/login" />;
}

export default function App() {
  const { user, logout } = useAuth();
  return (
    <>
      <nav className="nav">
        <Link to="/">DevConnect</Link>
        {user && (
          <>
            <Link to={`/profile/${user.id}`}>My Profile</Link>
            <button onClick={logout}>Logout</button>
          </>
        )}
      </nav>
      <main className="container">
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<Protected><Feed /></Protected>} />
          <Route path="/profile/:id" element={<Protected><Profile /></Protected>} />
        </Routes>
      </main>
    </>
  );
}
