/**
 * Storage Engine for Intelligent Literature Archive
 * Wraps localStorage to handle JSON encoding/decoding and keys.
 */
const Storage = {
    KEYS: {
        WORKS: 'ila_works',
        AUTHORS: 'ila_authors',
        SETTINGS: 'ila_settings',
        USERS: 'ila_users' // New key
    },

    init() {
        if (!localStorage.getItem(this.KEYS.WORKS)) {
            localStorage.setItem(this.KEYS.WORKS, JSON.stringify([]));
        }
        if (!localStorage.getItem(this.KEYS.AUTHORS)) {
            localStorage.setItem(this.KEYS.AUTHORS, JSON.stringify([]));
        }
        if (!localStorage.getItem(this.KEYS.SETTINGS)) {
            localStorage.setItem(this.KEYS.SETTINGS, JSON.stringify({
                theme: 'light',
                compactJson: false
            }));
        }
        // Initialize Default Users if not present
        if (!localStorage.getItem(this.KEYS.USERS)) {
            const defaultUsers = [
                { id: 'u1', username: 'admin', password: 'admin123', role: 'admin', name: 'Administrator' },
                { id: 'u2', username: 'writer', password: 'writer123', role: 'writer', name: 'John Writer' },
                { id: 'u3', username: 'reader', password: 'reader123', role: 'reader', name: 'Jane Reader' }
            ];
            localStorage.setItem(this.KEYS.USERS, JSON.stringify(defaultUsers));
        }
    },

    getUsers() {
        return JSON.parse(localStorage.getItem(this.KEYS.USERS) || '[]');
    },

    saveUser(user) {
        const users = this.getUsers();
        // Check duplicate
        if (users.some(u => u.username === user.username)) {
            return false; // Username taken
        }
        users.push(user);
        localStorage.setItem(this.KEYS.USERS, JSON.stringify(users));
        return true;
    },

    getWorks() {
        return JSON.parse(localStorage.getItem(this.KEYS.WORKS) || '[]');
    },

    saveWork(work) {
        const works = this.getWorks();
        works.unshift(work); // Add to beginning
        try {
            localStorage.setItem(this.KEYS.WORKS, JSON.stringify(works));
            return true;
        } catch (e) {
            console.error("Storage limit reached", e);
            alert("Storage limit reached! Cannot save this work. Please delete some items.");
            return false;
        }
    },

    updateWork(id, updatedWork) {
        let works = this.getWorks();
        const index = works.findIndex(w => w.id === id);
        if (index !== -1) {
            works[index] = { ...works[index], ...updatedWork };
            localStorage.setItem(this.KEYS.WORKS, JSON.stringify(works));
            return true;
        }
        return false;
    },

    deleteWork(id) {
        let works = this.getWorks();
        works = works.filter(w => w.id !== id);
        localStorage.setItem(this.KEYS.WORKS, JSON.stringify(works));
    },

    getWork(id) {
        const works = this.getWorks();
        return works.find(w => w.id === id);
    },

    getAuthors() {
        return JSON.parse(localStorage.getItem(this.KEYS.AUTHORS) || '[]');
    },

    // Author Management
    saveAuthor(author) {
        let authors = this.getAuthors();
        const index = authors.findIndex(a => a.id === author.id);
        if (index !== -1) {
            authors[index] = author;
        } else {
            authors.push(author);
        }
        localStorage.setItem(this.KEYS.AUTHORS, JSON.stringify(authors));
        return true;
    },

    deleteAuthor(id) {
        let authors = this.getAuthors();
        authors = authors.filter(a => a.id !== id);
        localStorage.setItem(this.KEYS.AUTHORS, JSON.stringify(authors));
    },

    getAuthor(id) {
        return this.getAuthors().find(a => a.id === id);
    },

    // Settings & Data
    getSettings() {
        return JSON.parse(localStorage.getItem(this.KEYS.SETTINGS) || '{"theme":"light","compactJson":false,"language":"English"}');
    },

    saveSettings(settings) {
        localStorage.setItem(this.KEYS.SETTINGS, JSON.stringify(settings));
    },

    exportData() {
        const data = {
            works: this.getWorks(),
            authors: this.getAuthors(),
            settings: this.getSettings(),
            exportDate: new Date().toISOString(),
            version: '1.0'
        };
        return JSON.stringify(data, null, 2);
    },

    importData(jsonString) {
        try {
            const data = JSON.parse(jsonString);
            if (data.works) localStorage.setItem(this.KEYS.WORKS, JSON.stringify(data.works));
            if (data.authors) localStorage.setItem(this.KEYS.AUTHORS, JSON.stringify(data.authors));
            if (data.settings) localStorage.setItem(this.KEYS.SETTINGS, JSON.stringify(data.settings));
            return true;
        } catch (e) {
            console.error("Import failed", e);
            return false;
        }
    },

    // Stats helpers
    getStats() {
        const works = this.getWorks();
        const authors = this.getAuthors();
        const uniqueAuthorsInWorks = new Set(works.map(w => w.metadata?.author || 'Unknown'));

        let totalWords = 0;
        works.forEach(w => {
            totalWords += w.metadata?.wordCount || 0;
        });

        return {
            totalWorks: works.length,
            totalAuthors: authors.length > 0 ? authors.length : uniqueAuthorsInWorks.size,
            totalWords: totalWords,
            lastAdded: works.length > 0 ? works[0] : null
        };
    }
};

Storage.init();
