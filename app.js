const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

// Connect MongoDB
mongoose
  .connect(
    "mongodb+srv://admin:admin123456789@quiz-data-cluster.v8xbusd.mongodb.net/performanceDB",
    { useNewUrlParser: true, useUnifiedTopology: true }
  )
  .then(() => console.log("MongoDB Connected"))
  .catch((err) => console.log(err));

// =================== Schemas ===================

// Student schema
const studentSchema = new mongoose.Schema({
  student_id: Number,
  name: String,
  grade: Number,
});
const Student = mongoose.model("Student", studentSchema, "students"); // collection: students

// Quiz schema
const quizSchema = new mongoose.Schema({
  quizzes: [
    {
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
    },
  ],
});

const optionSchema = new mongoose.Schema({
  id: Number,
  text: String
});

const questionSchema = new mongoose.Schema({
  id: Number,
  type: { type: String, default: "multiple-choice" }, // all MCQs
  question: String,
  options: [optionSchema],
  answerId: Number,
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
  deletedAt: { type: Date, default: null }
});

const subCategoryQuizSchema = new mongoose.Schema({
  subCategoryId: Number,
  subCategoryName: String,
  mainCategory: String,
  questions: [questionSchema]
});

// Collection: subCategoryQuizzes
const SubCategoryQuiz = mongoose.model("SubCategoryQuiz", subCategoryQuizSchema, "subCategoryQuizzes");


const Quiz = mongoose.model("Quiz", quizSchema, "quizStats"); // collection: quizStats

// =================== Routes ===================

// Test root
app.get("/", (req, res) => {
  res.send("Backend is working!");
});

// ===== Quizzes =====

// Get all quizzes (flattened)
app.get("/quizzes/effectiveness", async (req, res) => {
  try {
    const docs = await Quiz.find();
    const allQuizzes = docs.flatMap(doc => doc.quizzes || []);
    res.json(allQuizzes);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Test route for all quizzes
app.get("/test-quizzes", async (req, res) => {
  try {
    const docs = await Quiz.find();
    const allQuizzes = docs.flatMap(doc => doc.quizzes || []);
    console.log("All quizzes:", allQuizzes);
    res.json(allQuizzes);
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: err.message });
  }
});

// ===== Main Categories =====
app.get("/MainCategories", async (req, res) => {
  try {
    const docs = await Quiz.find();
    const mainCategoriesSet = new Map(); // id => name
    let idCounter = 1;

    docs.forEach(doc => {
      if (Array.isArray(doc.quizzes)) {
        doc.quizzes.forEach(q => {
          if (q.mainCategory && !mainCategoriesSet.has(q.mainCategory)) {
            mainCategoriesSet.set(q.mainCategory, idCounter++);
          }
        });
      }
    });

    const mainCategories = Array.from(mainCategoriesSet.entries()).map(([name, id]) => ({ id, name }));
    res.json(mainCategories);
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: err.message });
  }
});


// ===== SubCategories =====
// Get all SubCategories, optional filter by mainCategory
app.get("/SubCategories", async (req, res) => {
  try {
    const mainCategoryFilter = req.query.mainCategory; 
    const data = await Quiz.find(); 
    const subcategoriesSet = new Set();

    data.forEach(doc => {
      if (Array.isArray(doc.quizzes)) {          
        doc.quizzes.forEach(q => {
          if (!mainCategoryFilter || q.mainCategory === mainCategoryFilter) {
            if (q.subcategory) subcategoriesSet.add(q.subcategory);
          }
        });
      }
    });

    const subcategories = Array.from(subcategoriesSet).map(name => ({ name }));
    res.json(subcategories);
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: err.message });
  }
});



// ===== Students =====

// Get student names
app.get("/students/names", async (req, res) => {
  try {
    const students = await Student.find({}, { name: 1, student_id: 1, _id: 0 });
    res.json(students);
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: err.message });
  }
});

// Get student performance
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

// Get all subcategories with quizzes
app.get("/subcategories-quizzes", async (req, res) => {
  try {
    const data = await SubCategoryQuiz.find();
    res.json(data);
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: err.message });
  }
});

// Get questions by subCategoryId
app.get("/subcategories-quizzes/:id", async (req, res) => {
  try {
    const subCategoryId = parseInt(req.params.id);
    const subCategory = await SubCategoryQuiz.findOne({ subCategoryId });
    if (!subCategory) return res.status(404).json({ message: "SubCategory not found" });
    res.json(subCategory);
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: err.message });
  }
});

// Add a new subCategory with questions
app.post("/subcategories-quizzes", async (req, res) => {
  try {
    const newSubCategory = new SubCategoryQuiz(req.body);
    await newSubCategory.save();
    res.status(201).json(newSubCategory);
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: err.message });
  }
});




// =================== Start Server ===================
app.listen(5000, () => console.log("Server running on http://localhost:5000"));

