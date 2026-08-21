const express = require('express');
const cors = require('cors');
const fs = require('fs').promises;
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DB_PATH = path.join(__dirname, 'students.json');

app.use(cors());
app.use(express.json());

// Serve static frontend files from workspace root
app.use(express.static(__dirname));

// Serve the main index page (resolving potential case-sensitivity issues with Index.html on Render)
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'Index.html'));
});

app.get('/index.html', (req, res) => {
  res.sendFile(path.join(__dirname, 'Index.html'));
});

// Helper functions for Database operations
async function readDatabase() {
  try {
    const data = await fs.readFile(DB_PATH, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    if (error.code === 'ENOENT') {
      // Initialize with empty array if file does not exist
      await writeDatabase([]);
      return [];
    }
    throw error;
  }
}

async function writeDatabase(data) {
  await fs.writeFile(DB_PATH, JSON.stringify(data, null, 2), 'utf8');
}

// REST API Endpoints

// 1. Get all students
app.get('/api/students', async (req, res) => {
  try {
    const students = await readDatabase();
    res.json(students);
  } catch (error) {
    console.error('Error reading database:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// 2. Add a new student record
app.post('/api/students', async (req, res) => {
  try {
    const newStudent = req.body;

    // Validate inputs
    if (!newStudent.roll || !newStudent.name || !newStudent.grade || !newStudent.section) {
      return res.status(400).json({ error: 'Missing required fields: roll, name, grade, and section are required.' });
    }

    const students = await readDatabase();

    // Check if roll number already exists
    const rollExists = students.some(s => s.roll.toLowerCase() === newStudent.roll.toString().toLowerCase());
    if (rollExists) {
      return res.status(400).json({ error: `Roll number ${newStudent.roll} already exists in records.` });
    }

    // Default parameters if missing
    newStudent.roll = newStudent.roll.toString();
    newStudent.attendance = newStudent.attendance || '100%';
    newStudent.remarks = newStudent.remarks || '';
    newStudent.subjects = newStudent.subjects || [];

    students.push(newStudent);
    await writeDatabase(students);

    res.status(201).json(newStudent);
  } catch (error) {
    console.error('Error writing database:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// 3. Update an existing student record by roll number
app.put('/api/students/:roll', async (req, res) => {
  try {
    const { roll } = req.params;
    const updatedData = req.body;

    if (!updatedData.name || !updatedData.grade || !updatedData.section) {
      return res.status(400).json({ error: 'Missing required fields: name, grade, and section are required.' });
    }

    const students = await readDatabase();
    const index = students.findIndex(s => s.roll.toLowerCase() === roll.toLowerCase());

    if (index === -1) {
      return res.status(404).json({ error: `Student with roll number ${roll} not found.` });
    }

    // Maintain the roll number from URL parameter
    updatedData.roll = students[index].roll;
    updatedData.attendance = updatedData.attendance || '100%';
    updatedData.remarks = updatedData.remarks || '';
    updatedData.subjects = updatedData.subjects || [];

    students[index] = updatedData;
    await writeDatabase(students);

    res.json(updatedData);
  } catch (error) {
    console.error('Error writing database:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// 4. Delete a student record by roll number
app.delete('/api/students/:roll', async (req, res) => {
  try {
    const { roll } = req.params;

    const students = await readDatabase();
    const initialLength = students.length;
    const filteredStudents = students.filter(s => s.roll.toLowerCase() !== roll.toLowerCase());

    if (filteredStudents.length === initialLength) {
      return res.status(404).json({ error: `Student with roll number ${roll} not found.` });
    }

    await writeDatabase(filteredStudents);
    res.json({ message: `Student with roll number ${roll} deleted successfully.` });
  } catch (error) {
    console.error('Error writing database:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Start Server
app.listen(PORT, () => {
  console.log(`Student Result Portal running at http://localhost:${PORT}`);
});
