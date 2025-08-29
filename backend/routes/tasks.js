const express = require('express');
const router = express.Router();
const Task = require('../models/Task');
const OpenAI = require('openai');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// GET /api/tasks - Get all tasks
router.get('/', async (req, res) => {
  try {
    const tasks = await Task.find();
    res.json(tasks);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/tasks - Create a new task
router.post('/', async (req, res) => {
  const task = new Task({
    title: req.body.title,
    description: req.body.description,
    parentId: req.body.parentId,
    dependencies: req.body.dependencies,
  });

  try {
    const newTask = await task.save();
    res.status(201).json(newTask);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PUT /api/tasks/:id - Update a task
router.put('/:id', async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    if (req.body.title != null) {
      task.title = req.body.title;
    }
    if (req.body.description != null) {
      task.description = req.body.description;
    }
    if (req.body.parentId != null) {
      task.parentId = req.body.parentId;
    }
    if (req.body.dependencies != null) {
      task.dependencies = req.body.dependencies;
    }

    const updatedTask = await task.save();
    res.json(updatedTask);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE /api/tasks/:id - Delete a task
router.delete('/:id', async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }
    await task.deleteOne();
    res.json({ message: 'Task deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/generate-plan - Generate a WBS from an idea
router.post('/generate-plan', async (req, res) => {
  const { idea } = req.body;
  if (!idea) {
    return res.status(400).json({ message: 'Project idea is required' });
  }

  const prompt = `
Break down the following project idea into a hierarchical list of tasks and subtasks.
Return it in a bullet-point format where indentation represents hierarchy.
Start each line with a hyphen '-'.

Project Idea: "${idea}"

Example:
- Phase 1: Planning
  - Define project scope
  - Create timeline
- Phase 2: Development
  - Build feature A
    - Design UI
    - Implement logic
  - Build feature B
- Phase 3: Launch
`;

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.2, // Lower temperature for more deterministic output
    });

    const aiResponse = response.choices[0].message.content;
    const lines = aiResponse.trim().split('\n').filter(line => line.trim().startsWith('-'));

    const createdTasks = [];
    const parentStack = [{ id: null, indent: -1 }]; // Stack to keep track of parent tasks

    for (const line of lines) {
      const indent = line.search(/\S|$/);
      const title = line.trim().substring(1).trim(); // Remove hyphen and trim

      // Find the correct parent by comparing indentation
      while (parentStack.length > 1 && indent <= parentStack[parentStack.length - 1].indent) {
        parentStack.pop();
      }
      const parentId = parentStack[parentStack.length - 1].id;

      const newTask = new Task({
        title,
        parentId,
        description: '',
        dependencies: [],
      });

      const savedTask = await newTask.save();
      createdTasks.push(savedTask);
      parentStack.push({ id: savedTask._id, indent });
    }

    res.status(201).json(createdTasks);

  } catch (err) {
    console.error('Error generating plan from OpenAI:', err);
    res.status(500).json({ message: 'Failed to generate plan', error: err.message });
  }
});


module.exports = router;
