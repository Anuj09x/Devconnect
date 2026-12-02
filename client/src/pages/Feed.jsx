import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import imageCompression from 'browser-image-compression';
import api from '../api';
import { useAuth } from '../AuthContext';
import Comments from '../components/Comments';

export default function Feed() {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [hasMore, setHasMore] = useState(true);
  const [content, setContent] = useState('');
  const [file, setFile] = useState(null);
  const [q, setQ] = useState('');
  const [results, setResults] = useState(null);
  const [open, setOpen] = useState({});
  const [error, setError] = useState('');

  const load = async (reset = false) => {
    const { data } = await api.get('/posts/feed', { params: { cursor: reset ? undefined : cursor } });
    setPosts((p) => (reset ? data.items : [...p, ...data.items]));
    setCursor(data.nextCursor);
    setHasMore(!!data.nextCursor);
  };

  useEffect(() => { load(true); }, []);

  const createPost = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const fd = new FormData();
      fd.append('content', content);
      if (file) {
        const compressed = await imageCompression(file, { maxSizeMB: 1, maxWidthOrHeight: 1280 });
        fd.append('image', compressed);
      }
      const { data } = await api.post('/posts', fd);
      setPosts([data, ...posts]);
      setContent('');
      setFile(null);
      e.target.reset();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create post');
    }
  };

  const like = async (id) => {
    const { data } = await api.post(`/posts/${id}/like`);
    setPosts(posts.map((p) => (p._id === id ? { ...p, likes: Array(data.likes).fill(0) } : p)));
  };

  const removePost = async (id) => {
    if (!window.confirm('Delete this post?')) return;
    try {
      await api.delete(`/posts/${id}`);
      setPosts((ps) => ps.filter((p) => p._id !== id));
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete post');
    }
  };

  const toggleComments = (id) => setOpen({ ...open, [id]: !open[id] });

  const bumpCount = (id) =>
    setPosts((ps) => ps.map((p) => (p._id === id ? { ...p, commentCount: p.commentCount + 1 } : p)));

  const search = async (e) => {
    e.preventDefault();
    const { data } = await api.get('/search', { params: { q } });
    setResults(data);
  };

  return (
    <div>
      <form onSubmit={search} className="row">
        <input placeholder="Search users and posts" value={q} onChange={(e) => setQ(e.target.value)} />
        <button>Search</button>
      </form>
      {results && (
        <div className="card">
          <h4>Users</h4>
          {results.users.map((u) => <Link key={u._id} to={`/profile/${u._id}`}>{u.name} </Link>)}
          <h4>Posts</h4>
          {results.posts.map((p) => <p key={p._id}>{p.author?.name}: {p.content}</p>)}
        </div>
      )}

      <form onSubmit={createPost} className="card">
        <textarea placeholder="Share something..." value={content}
          onChange={(e) => setContent(e.target.value)} required />
        <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files[0])} />
        {error && <p className="error">{error}</p>}
        <button>Post</button>
      </form>

      {posts.map((p) => (
        <div key={p._id} className="card">
          <Link to={`/profile/${p.author._id}`}><b>{p.author.name}</b></Link>
          <p>{p.content}</p>
          {p.image && <img src={p.image} alt="" style={{ maxWidth: '100%' }} />}
          <button onClick={() => like(p._id)}>Like ({p.likes.length})</button>{' '}
          <button onClick={() => toggleComments(p._id)}>Comments ({p.commentCount})</button>{' '}
          {p.author._id === user.id && (
            <button onClick={() => removePost(p._id)}>Delete</button>
          )}
          {open[p._id] && <Comments postId={p._id} onAdded={() => bumpCount(p._id)} />}
        </div>
      ))}
      {hasMore && <button onClick={() => load()}>Load more</button>}
    </div>
  );
}