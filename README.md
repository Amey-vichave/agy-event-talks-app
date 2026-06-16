# BigQuery Release Notes Dashboard

A modern, responsive web application built with Python Flask, vanilla HTML, CSS, and JavaScript. It fetches the Google Cloud BigQuery Release Notes RSS/Atom feed, parses individual updates by category, and displays them on a sleek, interactive timeline. 

## Features
- **Live Feed Parsing**: Fetches and parses the XML feed on demand, splitting combined daily updates into individual cards.
- **Modern Dark Glassmorphism UI**: Beautifully designed dashboard with rich typography, neon glow effects, and interactive animations.
- **Search & Filtering**: Search through the updates instantly or filter by type (Features, Issues, Deprecations, and Others).
- **Custom Twitter/X Share Integration**: Select any update, edit it in a custom Twitter/X preview modal (featuring live preview and character count tracking), and share it directly.
- **Responsive Layout**: Designed for seamless viewing across mobile, tablet, and desktop screens.

## How to Run

1. **Prerequisites**: Make sure you have Python 3 installed.
2. **Setup and Start**:
   - Activate the virtual environment:
     ```bash
     source venv/bin/activate
     ```
   - Start the Flask development server:
     ```bash
     python app.py
     ```
3. **Open the Application**: Go to [http://127.0.0.1:5001](http://127.0.0.1:5001) in your browser.

## File Structure
- `app.py` - Flask backend that parses the XML feed and serves the API and frontend.
- `templates/index.html` - Main frontend template.
- `static/css/style.css` - Custom styling (animations, dark mode, glassmorphism, Twitter card mockup).
- `static/js/app.js` - Client-side state management, search, filtering, and Twitter Intent builder.
