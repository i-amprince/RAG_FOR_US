# Changelog

All notable changes to this project will be documented here.

---

## [v0.1.0] - Module 1: Repository Ingestion

### ✅ Features

* Initialized project structure.
* Set up Express backend.
* Configured environment variables.
* Implemented GitHub repository cloning using `simple-git`.
* Added recursive repository scanning.
* Ignored unnecessary folders (`node_modules`, `.git`, `dist`, `build`, etc.).
* Read supported source files into memory.
* Organized backend using controllers, routes, services, utilities, and processors-ready architecture.

### 📁 Current Flow

```
GitHub Repository URL
        ↓
Clone Repository
        ↓
Scan Files
        ↓
Read File Contents
        ↓
Structured Repository Data
```

### 🛠 Technologies

* Node.js
* Express.js
* JavaScript
* simple-git

### 🎯 Next Milestone

**Module 2 – Semantic Chunking**

Planned work:

* Integrate LangChain text splitters.
* Generate semantic chunks from source files.
* Attach metadata to every chunk.
* Prepare chunk data for embedding generation.
