const express = require('express');
const cors = require('cors');
require('dotenv').config();
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const admin = require('firebase-admin');
const serviceAccount = require('./serviceAccountKey.json'); // ✅ Use your actual file

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB URI
const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@faisal.yl6wev4.mongodb.net/?retryWrites=true&w=majority&appName=Faisal`;

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

// Firebase Admin Init
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

// MongoDB Collections
let sessionsCollection;
let materialsCollection;
let notesCollection;
let bookingsCollection;

async function run() {
  try {
    //await client.connect();
    const db = client.db('lecturelab');
    sessionsCollection = db.collection('sessions');
    materialsCollection = db.collection('materials');
    notesCollection = db.collection('notes');
    bookingsCollection = db.collection('bookings');

    console.log('✅ MongoDB connected');

    // ------------------ Sessions ------------------
    app.post('/sessions', async (req, res) => {
      try {
        const result = await sessionsCollection.insertOne(req.body);
        res.send({ success: true, insertedId: result.insertedId });
      } catch {
        res.status(500).send({ success: false, error: 'Failed to create session' });
      }
    });

    app.get('/sessions', async (req, res) => {
      try {
        const sessions = await sessionsCollection.find().toArray();
        res.send(sessions);
      } catch {
        res.status(500).send({ success: false, error: 'Failed to get sessions' });
      }
    });

    app.put('/sessions/:id', async (req, res) => {
      const id = req.params.id;
      const updated = req.body;
      delete updated._id;

      try {
        const result = await sessionsCollection.updateOne(
          { _id: new ObjectId(id) },
          { $set: updated }
        );
        result.modifiedCount > 0
          ? res.send({ success: true })
          : res.status(404).send({ success: false, error: 'Session not found or unchanged' });
      } catch {
        res.status(500).send({ success: false, error: 'Update failed' });
      }
    });

    app.delete('/sessions/:id', async (req, res) => {
      try {
        const result = await sessionsCollection.deleteOne({ _id: new ObjectId(req.params.id) });
        result.deletedCount > 0
          ? res.send({ success: true })
          : res.status(404).send({ success: false, error: 'Session not found' });
      } catch {
        res.status(500).send({ success: false, error: 'Delete failed' });
      }
    });

    // ------------------ Materials ------------------
    app.post('/materials', async (req, res) => {
      try {
        const result = await materialsCollection.insertOne(req.body);
        res.send({ success: true, insertedId: result.insertedId });
      } catch {
        res.status(500).send({ success: false, error: 'Upload failed' });
      }
    });

    app.get('/materials', async (req, res) => {
      try {
        const materials = await materialsCollection.find().toArray();
        res.send(materials);
      } catch {
        res.status(500).send({ success: false, error: 'Failed to fetch materials' });
      }
    });

    app.put('/materials/:id', async (req, res) => {
      const id = req.params.id;
      const updated = req.body;
      delete updated._id;

      try {
        const result = await materialsCollection.updateOne(
          { _id: new ObjectId(id) },
          { $set: updated }
        );
        result.modifiedCount > 0
          ? res.send({ success: true })
          : res.status(404).send({ success: false, error: 'Material not found or unchanged' });
      } catch {
        res.status(500).send({ success: false, error: 'Update failed' });
      }
    });

    app.delete('/materials/:id', async (req, res) => {
      try {
        const result = await materialsCollection.deleteOne({ _id: new ObjectId(req.params.id) });
        result.deletedCount > 0
          ? res.send({ success: true })
          : res.status(404).send({ success: false, error: 'Material not found' });
      } catch {
        res.status(500).send({ success: false, error: 'Delete failed' });
      }
    });

    // ------------------ Notes ------------------
    app.post('/notes', async (req, res) => {
      try {
        const result = await notesCollection.insertOne(req.body);
        res.send({ success: true, insertedId: result.insertedId });
      } catch {
        res.status(500).send({ success: false, error: 'Failed to save note' });
      }
    });

    app.get('/notes', async (req, res) => {
      try {
        const notes = await notesCollection.find().toArray();
        res.send(notes);
      } catch {
        res.status(500).send({ success: false, error: 'Failed to fetch notes' });
      }
    });

    app.delete('/notes/:id', async (req, res) => {
      try {
        const result = await notesCollection.deleteOne({ _id: new ObjectId(req.params.id) });
        result.deletedCount > 0
          ? res.send({ success: true })
          : res.status(404).send({ success: false, error: 'Note not found' });
      } catch {
        res.status(500).send({ success: false, error: 'Delete failed' });
      }
    });

    // ------------------ Bookings ------------------
    app.post('/bookings', async (req, res) => {
      try {
        const { sessionId, student } = req.body;

        const exists = await bookingsCollection.findOne({
          sessionId,
          'student.email': student.email,
        });

        if (exists) {
          return res.send({ success: false, error: 'You have already booked this session.' });
        }

        const result = await bookingsCollection.insertOne({
          sessionId,
          student,
          bookedAt: new Date(),
        });

        res.send({ success: true, insertedId: result.insertedId });
      } catch {
        res.status(500).send({ success: false, error: 'Booking failed' });
      }
    });

    app.get('/bookings', async (req, res) => {
      try {
        const data = await bookingsCollection.find().toArray();
        res.send(data);
      } catch {
        res.status(500).send({ success: false, error: 'Failed to retrieve bookings' });
      }
    });

    app.get('/bookings/:email', async (req, res) => {
      try {
        const email = req.params.email;
        const bookings = await bookingsCollection.find({ 'student.email': email }).toArray();
        res.send(bookings);
      } catch {
        res.status(500).send({ success: false, error: 'Failed to get student bookings' });
      }
    });

    app.delete('/bookings/:id', async (req, res) => {
      try {
        const id = req.params.id;

        if (!ObjectId.isValid(id)) {
          return res.status(400).send({ success: false, error: 'Invalid booking ID format' });
        }

        const result = await bookingsCollection.deleteOne({ _id: new ObjectId(id) });

        if (result.deletedCount > 0) {
          return res.send({ success: true, message: 'Booking cancelled' });
        } else {
          return res.status(404).send({ success: false, error: 'Booking not found' });
        }
      } catch (err) {
        console.error('❌ DELETE booking error:', err.message);
        return res.status(500).send({ success: false, error: 'Failed to cancel booking' });
      }
    });

    // ------------------ Tutors from Firebase Admin ------------------
    app.get('/tutors', async (req, res) => {
      try {
        const listUsers = await admin.auth().listUsers(1000);
        const tutors = listUsers.users
          .filter(user => user.displayName?.includes('-tutor'))
          .map(user => ({
            uid: user.uid,
            name: user.displayName,
            email: user.email,
            photoURL: user.photoURL || 'https://i.ibb.co/Sncnwqj/user.png',
          }));

        res.send(tutors);
      } catch (err) {
        console.error('❌ Failed to fetch tutors:', err.message);
        res.status(500).send({ success: false, error: 'Failed to fetch tutors' });
      }
    });
    app.get('/users', async (req, res) => {
  try {
    const listUsers = await admin.auth().listUsers(1000);
    const users = listUsers.users
      .filter(user => user.email !== 'admin@lecturelab.com') // exclude admin
      .map(user => ({
        uid: user.uid,
        name: user.displayName,
        email: user.email,
        role: user.displayName?.includes('-tutor') ? 'tutor' : 'student',
        photoURL: user.photoURL || 'https://i.ibb.co/Sncnwqj/user.png',
      }));

    res.send(users);
  } catch (err) {
    console.error('❌ Failed to fetch users:', err.message);
    res.status(500).send({ success: false, error: 'Failed to fetch users' });
  }
});


    // ------------------ Root ------------------
    app.get('/', (req, res) => {
      res.send('🚀 LectureLab backend is running...');
    });

    app.listen(port, () => {
      console.log(`🚀 LectureLab server is running on port ${port}`);
    });
  } catch (error) {
    console.error('❌ MongoDB connection error:', error);
  }
}

run();
