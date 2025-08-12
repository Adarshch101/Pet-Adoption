const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const path = require('path');

// Express setup
const app = express();
app.use(cors());
app.use(express.json());

// Serve static files (like index.html, CSS, JS) from the "public" folder
app.use(express.static(path.join(__dirname, 'public')));

// MongoDB connection
mongoose.connect('mongodb://localhost:27017/getafriend', { useNewUrlParser: true, useUnifiedTopology: true })
    .then(() => console.log('Connected to MongoDB'))
    .catch(err => console.log(err));

// User schema and model
const userSchema = new mongoose.Schema({
    fName: String,
    lName: String,
    email: { type: String, unique: true },
    phone: String,
    city: String,
    password: String,
});

const User = mongoose.model('User', userSchema);

const adoptionSchema = new mongoose.Schema({
    name: String,
    email: String,
    phone: String,
    address: String,
    home: String,
    members: Number,
    allergy: String,
    care: String,
    activity: String,
    info: String,
    additional: String,
});

const Adoption = mongoose.model('Adoption', adoptionSchema);

// Routes

// Register Route
function validateEmail(email) {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(email);
}
app.post('/register', async (req, res) => {
    const { fName, lName, email, phone, city, password } = req.body;

    // Check if email already exists
    const existingUser = await User.findOne({ email });
    if (!email || !validateEmail(email)) {
        return res.status(400).json({ message: 'Enter valid Email' });
    }
    if (existingUser) {
        return res.status(400).json({ message: 'Email already registered' });
    }
    if (!phone || phone.length !== 10) {
        return res.status(400).json({ message: 'Enter a valid phone number' });
    }
    if (!password || password.length < 8) {
        return res.status(400).json({ message: 'password must be of 8 charecters' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create new user
    const newUser = new User({ fName, lName, email, phone, city, password: hashedPassword });
    await newUser.save();

    res.status(201).json({ message: 'User registered successfully' });
});

// Login Route
app.post('/login', async (req, res) => {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
        return res.status(400).json({ message: 'Invalid email or password' });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
        return res.status(400).json({ message: 'Invalid email or password' });
    }

    // Create JWT token
    const token = jwt.sign({ userId: user._id }, 'your_jwt_secret', { expiresIn: '1h' });

    res.json({ message: 'Login successful', token });
});

// POST route to handle form submission
app.post('/adopt', async (req, res) => {
    const {
        name, email, phone, address, home, members, allergy,
        care, activity, info, additional,
    } = req.body;

    // Validate required fields
    if (!name || !email || !phone || !address || !home || !members || !allergy || !care) {
        return res.status(400).json({ message: 'Please fill all required fields' });
    }

    // Create new adoption request
    const newAdoption = new Adoption({
        name, email, phone, address, home, members, allergy, care, activity, info, additional,
    });

    try {
        await newAdoption.save();
        res.status(201).json({ message: 'Adoption form submitted successfully!' });
    } catch (error) {
        res.status(500).json({ message: 'Error saving form data', error: error.message });
    }
});

// Serve the index.html file when the root URL is accessed
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
app.listen(5000, () => {
    console.log('Server is running on http://localhost:5000');
});
