/**
 * Converter Engine
 * Handles Word -> JSON conversion
 */
const Converter = {
    /**
     * Parse a .docx file and return structured JSON
     * @param {File} file 
     * @returns {Promise<Object>}
     */
    async processFile(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();

            reader.onload = function (loadEvent) {
                const arrayBuffer = loadEvent.target.result;

                // Use Mammoth to extract raw text (good for reading) and HTML (good for structure)
                // We'll prioritize HTML to preserve paragraphs and headings
                mammoth.convertToHtml({ arrayBuffer: arrayBuffer })
                    .then(result => {
                        const html = result.value;
                        const messages = result.messages; // Warnings

                        // Parse HTML to create our structured JSON 'content' array
                        const contentStructure = Converter.parseHtmlToStructure(html);

                        const currentUser = Auth.getCurrentUser();

                        // Generate Metadata
                        const metadata = {
                            title: file.name.replace(/\.docx?$/, '').replace(/[_-]/g, ' '),
                            author: "Unknown", // Default
                            type: "Uncategorized", // Default
                            language: "English",
                            fileName: file.name,
                            fileSize: file.size,
                            convertedOn: new Date().toISOString(),
                            wordCount: contentStructure.reduce((acc, curr) => acc + (curr.text ? curr.text.split(/\s+/).length : 0), 0)
                        };

                        const jsonOutput = {
                            id: crypto.randomUUID(),
                            ownerId: currentUser ? currentUser.id : 'system', // Stamp owner
                            metadata: metadata,
                            content: contentStructure,
                            rawHtml: html // Store raw HTML for easier rendering if needed
                        };

                        resolve(jsonOutput);
                    })
                    .catch(error => {
                        reject(error);
                    });
            };

            reader.onerror = function (err) {
                reject(err);
            };

            reader.readAsArrayBuffer(file);
        });
    },

    /**
     * Simple HTML parser to create list of paragraph/heading objects
     * @param {string} html 
     */
    parseHtmlToStructure(html) {
        const parser = new DOMParser();
        const doc = parser.parseFromString(html, 'text/html');
        const elements = [];

        doc.body.childNodes.forEach(node => {
            if (node.nodeType === Node.ELEMENT_NODE) {
                const tagName = node.tagName.toLowerCase();
                const text = node.textContent.trim();

                if (text.length === 0) return; // Skip empty

                let type = 'paragraph';
                let level = 0;

                if (['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].includes(tagName)) {
                    type = 'heading';
                    level = parseInt(tagName.replace('h', ''));
                } else if (tagName === 'ul' || tagName === 'ol') {
                    // Logic for lists could go here, for now treat as block
                    // Note: Mammoth outputs <ul><li>...</li></ul>
                    type = 'list';
                }

                // If it's a list, we might want to iterate children
                if (type === 'list') {
                    Array.from(node.children).forEach(li => {
                        elements.push({
                            type: 'list-item',
                            text: li.textContent.trim()
                        });
                    });
                } else {
                    elements.push({
                        type: type,
                        level: level,
                        text: text
                    });
                }
            }
        });

        return elements;
    }
};
