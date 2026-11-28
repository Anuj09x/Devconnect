import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../AuthContext';

export default function Profile() {
  const { id } = useParams();
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [stats, setStats] = useState(null);
  const [repos, setRepos] = useState([]);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ bio: '', githubUsername: '', skills: '' });
  const isMe = user.id === id;

  const load = async () => {
    const { data } = await api.get(`/profile/${id}`);
    setProfile(data);
    setForm({
      bio: data.bio || '',
      githubUsername: data.githubUsername || '',
      skills: (data.skills || []).join(', '),
    });
    const s = await api.get(`/follow/${id}/stats`);
    setStats(s.data);
    if (data.githubUsername) {
      api.get(`/github/${data.githubUsername}/repos`)
        .then((r) => setRepos(r.data.repos))
        .catch(() => setRepos([]));
    }
  };

  useEffect(() => { load(); }, [id]);

  const toggleFollow = async () => {
    if (stats.isFollowing) await api.delete(`/follow/${id}`);
    else await api.post(`/follow/${id}`);
    load();
  };

  const save = async (e) => {
    e.preventDefault();
    await api.put('/profile/me', {
      bio: form.bio,
      githubUsername: form.githubUsername,
      skills: form.skills.split(',').map((s) => s.trim()).filter(Boolean),
    });
    setEditing(false);
    load();
  };

  if (!profile || !stats) return <p>Loading...</p>;

  return (
    <div>
      <div className="card">
        <h2>{profile.user.name}</h2>
        <p>{profile.bio}</p>
        <p>Skills: {(profile.skills || []).join(', ')}</p>
        <p>{stats.followers} followers · {stats.following} following</p>
        {isMe
          ? <button onClick={() => setEditing(!editing)}>Edit profile</button>
          : <button onClick={toggleFollow}>{stats.isFollowing ? 'Unfollow' : 'Follow'}</button>}
      </div>

      {editing && (
        <form onSubmit={save} className="card">
          <textarea placeholder="Bio" value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })} />
          <input placeholder="GitHub username" value={form.githubUsername}
            onChange={(e) => setForm({ ...form, githubUsername: e.target.value })} />
          <input placeholder="Skills (comma separated)" value={form.skills}
            onChange={(e) => setForm({ ...form, skills: e.target.value })} />
          <button>Save</button>
        </form>
      )}

      <h3>GitHub repositories</h3>
      {repos.map((r) => (
        <div key={r.id} className="card">
          <a href={r.url} target="_blank" rel="noreferrer"><b>{r.name}</b></a>
          <p>{r.description}</p>
          <small>{r.language} · ★ {r.stars}</small>
        </div>
      ))}
    </div>
  );
}