const mongoose = require('mongoose');

const TaskSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  parentId: {
    type: String,
    default: null
  },
  dependencies: {
    type: [String],
    default: []
  }
});

module.exports = mongoose.model('Task', TaskSchema);
