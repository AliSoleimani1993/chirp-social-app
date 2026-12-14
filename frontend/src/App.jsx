import { useState, useEffect } from 'react'
import './App.css'

function App() {

  //new state variable for the input fields
  const [posts, setPosts] = useState('');
  const [text, setText] = useState('');

  //Auhentication state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [isLoginView, setIsLoginView] = useState(true);

  //fetch posts
  useEffect(() => {
    fetch('https://chirp-backend-umv0.onrender.com/feed')
      .then((response) => response.json())
      .then((data) => {
        if (data && Array.isArray(data.posts)) {
          setPosts(data.posts);
        } else {
          console.log('backend response is not an array. Received:', data);
          setPosts([]);
        }
      })
      .catch((error) => console.error('Error fetching posts:', error));
      setPosts([]);
  }, []);

  //Fetch posts 

  const handleRegister = async (e) => {
    e.preventDefault();
    const response = await fetch('https://chirp-backend-umv0.onrender.com/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    const data = await response.json();
    if (response.ok) {
      alert('Registration successful! Please log in.');
      setIsLoginView(true);
    } else {
      alert(data.error)
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    const response = await fetch('https://chirp-backend-umv0.onrender.com/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    const data = await response.json();
    if (response.ok) {
      setToken(data.token);
      localStorage.setItem('token', data.token);
      setUsername('');
      setPassword('');
    } else {
      alert(data.error);
    }
  };

  const handleLogout = () => {
    setToken('');
    localStorage.removeItem('token');
  };

  const handelSubmit = (e) => {
    e.preventDefault();
    fetch('https://chirp-backend-umv0.onrender.com/posts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}` //sending token here
      },
      body: JSON.stringify({ user: 'Ali', text: text }),
    })
      .then((response) => response.json())
      .then((savedPost) => {
        if (savedPost.error) {
          alert(savedPost.error);
        } else {
          setPosts([savedPost, ...posts]);
          
          setText('');

        }
      })



      
      .catch((error) => console.error('Error saving post:', error));

    };


    const handleDelete = async (postId) => {
      //ask for confirmation before deleting
      if (!window.confirm('Are you sure you want to delete this post?')) return;
        try {
          const response = await fetch(`https://chirp-backend-umv0.onrender.com/posts/${postId}`, {
            method: 'DELETE',
            headers: {
              'Authorization': `Bearer ${token}`
            }
          });


          if (response.ok) {
            setPosts(posts.filter((post) => post._id !== postId));
          } else {
            const data = await response.json();
            alert(data.error);
          }
        } catch (error) {
          console.error('Error deleting post:', error);
      }
    };

    //if notoken

    if (!token) {

  return (
    <div className="auth-container">
      <h1>chirp</h1>
      <h2>{isLoginView ? 'Login' : 'Register'}</h2>
      <form onSubmit={isLoginView ? handleLogin : handleRegister}>
        <input
          type="text"
          placeholder="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <button type="submit">{isLoginView ? 'Login' : 'Register'}</button>
      </form>


      <button style={{ marginTop: '20px', width: '100%', backgroundColor: '#10b981', color: 'white', padding: '10px', border: 'none', borderRadius: '5px', cursor: 'pointer', fontweight: 'bold' }}
        onClick={() => setIsLoginView(!isLoginView)}
        >
    
 { isLoginView ? "Need an account? Click here to register." : "Already have an account? Click here to login."}
 </button>
    </div>
  );
}

//if token exists
return (
  <div className="app-container">
    <div className="header">
      <h1>chirp</h1>
      <button onClick={handleLogout} className="logout-btn">
        Logout
      </button>
    </div>
    <form onSubmit={handelSubmit} className="post-form">
      <input
        type="text"
        placeholder="What's on your mind?"
        value={text}
        onChange={(e) => setText(e.target.value)}
        required
        />
      <button type="submit">Post</button>
    </form>
    <div className="feed">
        {Array.isArray(posts) && posts.map((post) => (
          <div key={post._id} className="post-card">
            <div className="post-header">
              <h3>{post.user}</h3>
              <button onClick={() => handleDelete(post._id)} className="delete-btn">Delete</button>
            </div>
            <p>{post.text}</p>
          </div>
        ))}
      
    </div>
  </div>
);
}

export default App;
