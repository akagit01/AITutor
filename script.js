// Python Learning Assistant - Main JavaScript File

class PythonLearningAssistant {
    constructor() {
        this.pyodide = null;
        this.codeEditor = null;
        this.apiToken = '';
        this.lastAiResponse = '';
        this.isInitialized = false;
        
        // Initialize the application
        this.init();
    }

    async init() {
        try {
            // Initialize UI components first (these are more reliable)
            this.setupEventListeners();
            this.loadSavedToken();
            this.initializeFeatherIcons();
            this.setupCodeEditor();
            
            // Initialize Pyodide in background
            this.initializePyodide().catch(error => {
                console.error('Pyodide initialization failed:', error);
                this.showError('Python environment failed to load, but the interface is ready to use.');
            });
            
            this.isInitialized = true;
            console.log('Python Learning Assistant interface initialized successfully');
        } catch (error) {
            console.error('Failed to initialize application:', error);
            this.showError('Failed to initialize the application. Please refresh the page.');
        }
    }

    async initializePyodide() {
        this.showLoading('Initializing Python environment...');
        
        try {
            // Add a small delay to ensure page is fully loaded
            await new Promise(resolve => setTimeout(resolve, 1000));
            
            this.pyodide = await loadPyodide({
                indexURL: "https://cdn.jsdelivr.net/pyodide/v0.24.1/full/"
            });
            
            // Install common packages that students might need (do this in background)
            setTimeout(async () => {
                try {
                    await this.pyodide.loadPackage(['numpy', 'matplotlib']);
                    console.log('Additional packages loaded');
                } catch (err) {
                    console.warn('Could not load additional packages:', err);
                }
            }, 2000);
            
            console.log('Pyodide initialized successfully');
        } catch (error) {
            console.error('Failed to initialize Pyodide:', error);
            // Don't throw error - allow app to work without Python for now
            this.showError('Python environment failed to load. You can still use the chat feature.');
        } finally {
            this.hideLoading();
        }
    }

    setupCodeEditor() {
        const textarea = document.getElementById('codeEditor');
        this.codeEditor = CodeMirror.fromTextArea(textarea, {
            mode: 'python',
            theme: 'monokai',
            lineNumbers: true,
            indentUnit: 4,
            indentWithTabs: false,
            lineWrapping: true,
            autoCloseBrackets: true,
            matchBrackets: true,
            extraKeys: {
                'Ctrl-Enter': () => this.runCode(),
                'Cmd-Enter': () => this.runCode(),
                'Tab': function(cm) {
                    if (cm.somethingSelected()) {
                        cm.indentSelection('add');
                    } else {
                        cm.replaceSelection('    ', 'end');
                    }
                }
            }
        });

        // Set initial focus
        setTimeout(() => {
            this.codeEditor.focus();
        }, 100);
    }

    setupEventListeners() {
        // Code execution
        document.getElementById('runCode').addEventListener('click', () => this.runCode());
        document.getElementById('clearCode').addEventListener('click', () => this.clearCode());

        // Chat functionality
        document.getElementById('sendMessage').addEventListener('click', () => this.sendMessage());
        document.getElementById('chatInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.sendMessage();
            }
        });

        // Utility buttons
        document.getElementById('reviewCode').addEventListener('click', () => this.reviewCode());
        document.getElementById('clearChat').addEventListener('click', () => this.clearChat());
        document.getElementById('speakLast').addEventListener('click', () => this.speakLastResponse());

        // API Token management
        document.getElementById('saveToken').addEventListener('click', () => this.saveApiToken());
        document.getElementById('apiToken').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.saveApiToken();
            }
        });
    }

    initializeFeatherIcons() {
        feather.replace();
    }

    // Code Execution Methods
    async runCode() {
        if (!this.pyodide) {
            this.showError('Python environment not ready. Please wait...');
            return;
        }

        const code = this.codeEditor.getValue();
        if (!code.trim()) {
            this.showError('Please enter some Python code to run.');
            return;
        }

        const outputElement = document.getElementById('output');
        const errorElement = document.getElementById('error');
        
        // Clear previous output
        outputElement.textContent = '';
        errorElement.textContent = '';

        this.showLoading('Running Python code...');

        try {
            // Capture stdout
            this.pyodide.runPython(`
import sys
from io import StringIO
sys.stdout = StringIO()
sys.stderr = StringIO()
            `);

            // Execute user code
            this.pyodide.runPython(code);

            // Get output
            const stdout = this.pyodide.runPython('sys.stdout.getvalue()');
            const stderr = this.pyodide.runPython('sys.stderr.getvalue()');

            // Reset stdout/stderr
            this.pyodide.runPython(`
sys.stdout = sys.__stdout__
sys.stderr = sys.__stderr__
            `);

            if (stdout) {
                outputElement.textContent = stdout;
            } else {
                outputElement.textContent = 'Code executed successfully (no output)';
            }

            if (stderr) {
                errorElement.textContent = stderr;
            }

        } catch (error) {
            errorElement.textContent = `Error: ${error.message}`;
        } finally {
            this.hideLoading();
        }
    }

    clearCode() {
        this.codeEditor.setValue('# Write your Python code here\n\n');
        this.codeEditor.focus();
        
        // Clear output
        document.getElementById('output').textContent = '';
        document.getElementById('error').textContent = '';
    }

    // Chat and AI Methods
    async sendMessage() {
        const input = document.getElementById('chatInput');
        const message = input.value.trim();
        
        if (!message) return;
        if (!this.apiToken) {
            this.showError('Please enter your Hugging Face API token first.');
            return;
        }

        // Add user message to chat
        this.addMessage(message, 'user');
        input.value = '';

        // Get AI response
        await this.getAiResponse(message);
    }

    async getAiResponse(userMessage) {
        this.showLoading('Getting AI tutor response...');

        try {
            const systemPrompt = `You are a strict but helpful Python programming tutor. Your role is to:
1. Explain Python concepts clearly and thoroughly
2. Provide detailed, educational responses
3. Give constructive feedback on code
4. Encourage best practices
5. Be patient but maintain high standards
6. Use examples to illustrate points
7. Break down complex topics into digestible parts

Always maintain a professional, educational tone. Focus on helping the student learn and understand Python deeply.`;

            const response = await fetch('https://api-inference.huggingface.co/models/mistralai/Mistral-7B-Instruct-v0.1', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.apiToken}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    inputs: `<s>[INST] ${systemPrompt}\n\nStudent Question: ${userMessage} [/INST]`,
                    parameters: {
                        max_new_tokens: 500,
                        temperature: 0.7,
                        do_sample: true,
                        return_full_text: false
                    }
                })
            });

            if (!response.ok) {
                throw new Error(`API request failed: ${response.status} ${response.statusText}`);
            }

            const data = await response.json();
            
            if (data.error) {
                throw new Error(data.error);
            }

            let aiResponse = '';
            if (Array.isArray(data) && data[0]?.generated_text) {
                aiResponse = data[0].generated_text.trim();
            } else if (data.generated_text) {
                aiResponse = data.generated_text.trim();
            } else {
                throw new Error('Unexpected response format from AI API');
            }

            // Store for TTS
            this.lastAiResponse = aiResponse;

            // Add AI response to chat
            this.addMessage(aiResponse, 'ai');

            // Speak the response if TTS is enabled
            if (document.getElementById('enableTTS').checked) {
                this.speakText(aiResponse);
            }

        } catch (error) {
            console.error('AI API Error:', error);
            const errorMessage = `I apologize, but I'm having trouble connecting to the AI service. Error: ${error.message}. Please check your API token and try again.`;
            this.addMessage(errorMessage, 'ai');
        } finally {
            this.hideLoading();
        }
    }

    async reviewCode() {
        const code = this.codeEditor.getValue().trim();
        if (!code) {
            this.showError('Please write some Python code first before requesting a review.');
            return;
        }

        const reviewRequest = `Please review this Python code and provide detailed feedback on:
1. Code correctness and potential bugs
2. Code style and best practices
3. Performance considerations
4. Suggestions for improvement
5. Educational insights

Here's the code:
\`\`\`python
${code}
\`\`\``;

        document.getElementById('chatInput').value = reviewRequest;
        await this.sendMessage();
    }

    addMessage(content, type) {
        const chatMessages = document.getElementById('chatMessages');
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${type}-message fade-in`;

        const headerDiv = document.createElement('div');
        headerDiv.className = 'message-header';
        
        if (type === 'user') {
            headerDiv.innerHTML = '<i data-feather="user" class="me-2"></i><strong>You</strong>';
        } else {
            headerDiv.innerHTML = '<i data-feather="cpu" class="me-2"></i><strong>AI Tutor</strong>';
        }

        const contentDiv = document.createElement('div');
        contentDiv.className = 'message-content';
        
        // Format the content (handle code blocks, etc.)
        contentDiv.innerHTML = this.formatMessageContent(content);

        messageDiv.appendChild(headerDiv);
        messageDiv.appendChild(contentDiv);
        chatMessages.appendChild(messageDiv);

        // Scroll to bottom
        chatMessages.scrollTop = chatMessages.scrollHeight;

        // Update icons
        feather.replace();
    }

    formatMessageContent(content) {
        // Basic formatting for code blocks and inline code
        let formatted = content
            .replace(/```python\n([\s\S]*?)```/g, '<pre class="python-code">$1</pre>')
            .replace(/```([\s\S]*?)```/g, '<pre>$1</pre>')
            .replace(/`([^`]+)`/g, '<code>$1</code>')
            .replace(/\n/g, '<br>');

        return formatted;
    }

    clearChat() {
        const chatMessages = document.getElementById('chatMessages');
        chatMessages.innerHTML = `
            <div class="message ai-message">
                <div class="message-header">
                    <i data-feather="cpu" class="me-2"></i>
                    <strong>AI Tutor</strong>
                </div>
                <div class="message-content">
                    Chat cleared! I'm ready to help you learn Python. Ask me any questions about Python concepts, syntax, or request code reviews!
                </div>
            </div>
        `;
        feather.replace();
    }

    // Text-to-Speech Methods
    speakText(text) {
        if ('speechSynthesis' in window) {
            // Cancel any ongoing speech
            speechSynthesis.cancel();

            const utterance = new SpeechSynthesisUtterance(text);
            utterance.rate = 0.9;
            utterance.pitch = 1.0;
            utterance.volume = 0.8;

            // Try to use a more natural voice
            const voices = speechSynthesis.getVoices();
            const preferredVoice = voices.find(voice => 
                voice.name.includes('Google') || 
                voice.name.includes('Microsoft') ||
                voice.lang.startsWith('en')
            );
            
            if (preferredVoice) {
                utterance.voice = preferredVoice;
            }

            speechSynthesis.speak(utterance);
        } else {
            console.warn('Text-to-speech not supported in this browser');
        }
    }

    speakLastResponse() {
        if (this.lastAiResponse) {
            this.speakText(this.lastAiResponse);
        } else {
            this.showError('No AI response to speak yet.');
        }
    }

    // API Token Management
    saveApiToken() {
        const tokenInput = document.getElementById('apiToken');
        const token = tokenInput.value.trim();
        
        if (!token) {
            this.showError('Please enter a valid Hugging Face API token.');
            return;
        }

        this.apiToken = token;
        localStorage.setItem('hf_api_token', token);
        
        // Visual feedback
        const saveButton = document.getElementById('saveToken');
        const originalText = saveButton.textContent;
        saveButton.textContent = 'Saved!';
        saveButton.classList.add('btn-success');
        
        setTimeout(() => {
            saveButton.textContent = originalText;
            saveButton.classList.remove('btn-success');
        }, 2000);

        console.log('API token saved successfully');
    }

    loadSavedToken() {
        const savedToken = localStorage.getItem('hf_api_token');
        if (savedToken) {
            this.apiToken = savedToken;
            document.getElementById('apiToken').value = savedToken;
        }
    }

    // Utility Methods
    showLoading(message = 'Loading...') {
        const loadingIndicator = document.getElementById('loadingIndicator');
        const loadingText = loadingIndicator.querySelector('div:last-child');
        loadingText.textContent = message;
        loadingIndicator.style.display = 'block';
    }

    hideLoading() {
        document.getElementById('loadingIndicator').style.display = 'none';
    }

    showError(message) {
        // Create a toast-like error message
        const errorDiv = document.createElement('div');
        errorDiv.className = 'alert alert-danger alert-dismissible fade show position-fixed top-0 start-50 translate-middle-x';
        errorDiv.style.zIndex = '1100';
        errorDiv.style.marginTop = '20px';
        errorDiv.innerHTML = `
            <strong>Error:</strong> ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        `;
        
        document.body.appendChild(errorDiv);
        
        // Auto-remove after 5 seconds
        setTimeout(() => {
            if (errorDiv.parentNode) {
                errorDiv.remove();
            }
        }, 5000);
    }
}

// Initialize the application when the DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM loaded, starting Python Learning Assistant...');
    try {
        window.pythonAssistant = new PythonLearningAssistant();
        console.log('Python Learning Assistant created successfully');
    } catch (error) {
        console.error('Failed to create Python Learning Assistant:', error);
        document.body.innerHTML = `
            <div class="alert alert-danger m-3">
                <h4>Application Error</h4>
                <p>Failed to initialize the Python Learning Assistant: ${error.message}</p>
                <p>Please refresh the page and try again.</p>
            </div>
        `;
    }
});

// Handle page visibility changes to manage speech synthesis
document.addEventListener('visibilitychange', () => {
    if (document.hidden && 'speechSynthesis' in window) {
        speechSynthesis.cancel();
    }
});

// Global error handler
window.addEventListener('error', (event) => {
    console.error('Global error:', event.error);
});

// Service worker for offline support (optional enhancement)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        // We're not implementing a service worker in this version,
        // but this is where it would be registered for offline support
        console.log('Service worker support detected');
    });
}
