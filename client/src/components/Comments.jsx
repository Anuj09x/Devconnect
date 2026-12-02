import { useEffect, useState } from 'react';
import api from '../api';

export default function Comments({ postId, onAdded }) {
  const [comments, setComments] = useState([]);
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(`/posts/${postId}/comments`)
      .then(({ data }) => setComments(data))
      .catch(() => setError('Could not load comments'))
      .finally(() => setLoading(false));
  }, [postId]);

  const submit = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setError('');
    try {
      const { data } = await api.post(`/posts/${postId}/comments`, {
        content: text,
        parent: replyTo,
      });
      setComments([...comments, data]);
      setText('');
      setReplyTo(null);
      onAdded?.();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not post comment');
    }
  };

  const repliesOf = (id) => comments.filter((c) => c.parent === id);

  const renderComment = (c, depth) => (
    <div key={c._id} className="comment" style={{ marginLeft: depth * 20 }}>
      <b>{c.author?.name}</b>
      <p>{c.content}</p>
      <small className="link" onClick={() => setReplyTo(c._id)}>Reply</small>
      {repliesOf(c._id).map((r) => renderComment(r, depth + 1))}
    </div>
  );

  if (loading) return <p>Loading comments...</p>;

  return (
    <div className="comments">
      {comments.filter((c) => !c.parent).map((c) => renderComment(c, 0))}
      {comments.length === 0 && <p><small>No comments yet</small></p>}

      <form onSubmit={submit}>
        {replyTo && (
          <small className="link" onClick={() => setReplyTo(null)}>
            Replying to a comment (click to cancel)
          </small>
        )}
        <input
          placeholder="Write a comment..."
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        {error && <p className="error">{error}</p>}
        <button type="submit">Comment</button>
      </form>
    </div>
  );
}