import xml.etree.ElementTree as ET
import requests
import re
from flask import Flask, jsonify, render_template

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

def strip_html(html_str):
    # Strip HTML tags
    text = re.sub(r'<[^>]+>', '', html_str)
    # Normalize whitespace
    text = re.sub(r'\s+', ' ', text).strip()
    return text

def parse_feed():
    try:
        response = requests.get(FEED_URL, timeout=10)
        response.raise_for_status()
        xml_data = response.content
        
        # Atom feed namespace mapping
        ns = {'atom': 'http://www.w3.org/2005/Atom'}
        root = ET.fromstring(xml_data)
        
        entries = []
        for entry in root.findall('atom:entry', ns):
            title_elem = entry.find('atom:title', ns)
            updated_elem = entry.find('atom:updated', ns)
            link_elem = entry.find('atom:link', ns)
            content_elem = entry.find('atom:content', ns)
            
            date = title_elem.text if title_elem is not None else "Unknown Date"
            updated = updated_elem.text if updated_elem is not None else ""
            
            # Extract alternate link URL
            link = ""
            if link_elem is not None:
                link = link_elem.attrib.get('href', '')
            
            content_html = content_elem.text if content_elem is not None else ""
            
            # Parse individual update items within the HTML CDATA
            updates = []
            if content_html:
                # Split the CDATA by h3 header elements: <h3>Type</h3>
                parts = re.split(r'<h3>(.*?)</h3>', content_html)
                # re.split returns [before, type1, after1, type2, after2, ...]
                for i in range(1, len(parts), 2):
                    update_type = parts[i].strip()
                    update_content_html = parts[i+1].strip() if i+1 < len(parts) else ""
                    
                    # Generate plain text version for sharing/tweeting
                    plain_text = strip_html(update_content_html)
                    
                    updates.append({
                        "type": update_type,
                        "content_html": update_content_html,
                        "plain_text": plain_text
                    })
            
            if updates:
                entries.append({
                    "date": date,
                    "updated": updated,
                    "link": link,
                    "updates": updates
                })
        
        return entries, None
    except Exception as e:
        return None, str(e)

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/release-notes')
def get_release_notes():
    entries, error = parse_feed()
    if error:
        return jsonify({"error": error}), 500
    return jsonify(entries)

if __name__ == '__main__':
    # Running on port 5001 to avoid conflicts
    app.run(debug=True, port=5001)
