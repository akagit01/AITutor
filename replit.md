# Python Learning Assistant

## Overview

A web-based interactive Python learning environment that combines a code editor, Python interpreter, and AI-powered tutoring capabilities. The application provides students with a comprehensive platform to write, execute, and learn Python code with real-time feedback and guidance from an AI assistant powered by Hugging Face models.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Single Page Application (SPA)**: Built with vanilla JavaScript for simplicity and educational transparency
- **Component-based Design**: Organized around a main `PythonLearningAssistant` class that manages all application functionality
- **Responsive Layout**: Bootstrap 5 framework ensures mobile-friendly interface across devices
- **Code Editor Integration**: CodeMirror library provides syntax highlighting, themes, and advanced editing features for Python code

### Python Execution Environment
- **Browser-based Python**: Pyodide integration enables full Python execution directly in the browser without server dependencies
- **Package Management**: Pre-loads common scientific packages (NumPy, Matplotlib) for enhanced learning capabilities
- **Isolated Execution**: Each code execution runs in a sandboxed environment for security and reliability

### AI Integration Architecture
- **Token-based Authentication**: Secure API token management for Hugging Face services
- **Client-side AI Communication**: Direct browser-to-API communication eliminates need for backend proxy
- **Contextual Learning Support**: AI responses tailored to code execution results and student queries

### Data Management
- **Local Storage**: Browser localStorage used for persisting API tokens and user preferences
- **Session State**: In-memory management of code editor content, execution history, and AI conversation context
- **No Backend Database**: Purely client-side architecture reduces complexity and deployment requirements

### Error Handling and User Experience
- **Graceful Degradation**: Application functions without AI features if token not provided
- **Real-time Feedback**: Immediate visual feedback for code execution, errors, and system status
- **Loading States**: Clear indicators during Python environment initialization and AI requests

## External Dependencies

### Core Libraries
- **Pyodide v0.24.1**: Browser-based Python interpreter and scientific computing stack
- **CodeMirror 5.65.12**: Advanced code editor with syntax highlighting and themes
- **Bootstrap 5.3.0**: CSS framework for responsive design and UI components
- **Feather Icons**: Lightweight icon library for consistent UI elements

### AI Services
- **Hugging Face API**: Natural language processing for AI tutoring capabilities
- **Model Integration**: Support for various Hugging Face models for code explanation and learning assistance

### Python Packages (via Pyodide)
- **NumPy**: Numerical computing support for mathematical operations
- **Matplotlib**: Data visualization capabilities for graphical output
- **Standard Library**: Full Python standard library available through Pyodide

### CDN Dependencies
- All external libraries loaded via CDN for simplified deployment
- No build process required, enabling direct file hosting
- Offline functionality limited by CDN dependency requirements