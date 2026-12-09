const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const app = express();
const PORT = 3000;

// Middleware
app.use(express.json());
app.use(cors());
// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log('MongoDB connected sucessfully'))
    .catch((err) => console.log('MongoDB connection error:', err));


// Create the Schema here is for blueprint for post
const postSchema = new mongoose.Schema({
   userId: {
    type: String,
    required: true
   },
   user:{
    type: String,
    required: true
   },
    text: {
        type: String,
        required: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Access denied. please log in.' });
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, decodedUser) => {
        if (err) {
            return res.status(403).json({ error: 'Invalid token.' });
        }
        req.user = decodedUser;
        next();
    });
};

//create the user schema
const userSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true,
        unique: true
    },
    password: {
        type: String,
        required: true
    }
});

const User = mongoose.model('User', userSchema);

// Create the Module
const Post = mongoose.model('Post', postSchema);

// Route to get all posts
app.get('/feed', async (req, res) => {
    try {
        const posts = await Post.find();
        res.json({ posts: posts});
    } catch (err) {
        res.status(500).json({ error: 'failed to get post' });
    }
});

// Route to create a new post
app.post('/posts', authenticateToken, async (req, res) => {
    try {
        const newPost = new Post({
            userId: req.user.userId,
            user: req.body.user,
            text: req.body.text
        });

        const savedPost = await newPost.save();
        res.status(201).json({ post: savedPost });
    } catch (error) {
        res.status(500).json({ error: 'failed to create post' });
    }
});


//delete a post
app.delete('/posts/:id', authenticateToken, async (req, res) => {
    try {
        // Find the post by ID in url
        const post = await Post.findById(req.params.id);
        // Check if the post exists
        if (!post) {
            return res.status(404).json({ error: 'Post not found' });
        }
        // Check if the user trying to delete the post
        if (post.userId !== req.user.userId) {
            return res.status(403).json({ error: 'You are not authorized to delete this post' });
        }



         // Delete it
         await Post.deleteOne({ message: "Post deleted successfully" });

    } catch (error) {
        console.log(error);
        res.status(500).json({ error: 'Failed to delete post' });
    }
});

//Register route
app.post('/register', async (req, res) => {
    try {
        const { username, password } = req.body;

        // Check if the username already exists
        const existingUser = await User.findOne({ username });
        if (existingUser) {
            return res.status(400).json({ error: 'Username already taken' });
        }

        // Hash the password 

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Create the user
        const newUser = new User({
            username: username,
            password: hashedPassword // save the scrambled password
        });

        //save to MongoDB
        const savedUser = await newUser.save();
        res.status(201).json({ message: 'User registered successfully', userId: savedUser._id });
    } catch (err) {
        res.status(500).json({ error: 'Failed to register user' });
    }
});

//Login route
app.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;

        const user = await User.findOne({ username });
        if (!user) {
            return res.status(400).json({ error: "User not found" });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ error: "Invalid password" });
        }

        const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '1h' });

        res.json({ message: "Login successful", token: token, username: user.username });
     } catch (err) {
        console.log(error);
        res.status(500).json({ error: "Failed to login" });
    }
});

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});