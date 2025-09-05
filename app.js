const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

mongoose
  .connect(
    "mongodb+srv://admin:admin123456789@quiz-data-cluster.v8xbusd.mongodb.net/performanceDB",
    { useNewUrlParser: true, useUnifiedTopology: true }
  )
  .then(() => console.log("MongoDB Connected"))
  .catch((err) => console.log(err));

const studentSchema = new mongoose.Schema({
  student_id: Number,
  name: String,
  grade: Number,
});
const Student = mongoose.model("Student", studentSchema);

const quizSchema = new mongoose.Schema({
  quiz_id: Number,
  title: String,
  subcategory: String,
  mainCategory: String,
  completionRate: Number,
  difficulty: {
    easy: Number,
    medium: Number,
    hard: Number,
  },
});

const Quiz = mongoose.model("Quiz", quizSchema);

app.get("/quizzes/effectiveness", async (req, res) => {
  try {
    const quizzes = await Quiz.find();
    res.json(quizzes);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/students/performance", async (req, res) => {
  try {
    const students = await Student.find();
    const totalStudents = students.length;
    const avgScore = totalStudents
      ? students.reduce((sum, s) => sum + s.grade, 0) / totalStudents
      : 0;
    const passed = students.filter((s) => s.grade >= 50).length;
    const failed = totalStudents - passed;
    const motivated = students.filter((s) => s.grade >= 75).length;
    const weak = students.filter((s) => s.grade < 50).length;

    res.json({
      totalStudents,
      avgScore,
      passRate: totalStudents ? (passed / totalStudents) * 100 : 0,
      failRate: totalStudents ? (failed / totalStudents) * 100 : 0,
      motivatedStudents: motivated,
      weakStudents: weak,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


app.get("/students/names", async (req, res) => {
  try {
    const students = await Student.find({}, { name: 1, student_id: 1, _id: 0 });
    res.json(students);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});



app.listen(5000, () => console.log("Server running on http://localhost:5000"));
app.get("/", (req, res) => {
  res.send("Backend is working!");
});
