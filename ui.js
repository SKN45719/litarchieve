/**
 * UI Controller
 * Manages rendering of different views
 */
const UI = {
    renderDashboard() {
        const stats = Storage.getStats();
        const works = Storage.getWorks().slice(0, 5); // Recent 5

        // Populate Stats
        $('#stat-total-works').text(stats.totalWorks);
        $('#stat-total-authors').text(stats.totalAuthors);
        $('#stat-total-words').text(stats.totalWords.toLocaleString());

        if (stats.lastAdded) {
            $('#stat-last-added').text(stats.lastAdded.metadata.title);
            $('#stat-last-date').text(new Date(stats.lastAdded.metadata.convertedOn).toLocaleDateString());
        } else {
            $('#stat-last-added').text('-');
            $('#stat-last-date').text('No activity');
        }

        // Populate Recent List
        const $list = $('#dashboard-recent-list');
        if (works.length > 0) {
            $list.empty();
            works.forEach(work => {
                const date = new Date(work.metadata.convertedOn).toLocaleDateString();
                const html = `
                    <div class="list-group-item d-flex justify-content-between align-items-center py-3">
                        <div>
                            <h6 class="mb-1 text-primary fw-bold" role="button" onclick="app.loadReader('${work.id}')">${work.metadata.title}</h6>
                            <small class="text-muted"><i class="bi bi-person"></i> ${work.metadata.author} &bull; <i class="bi bi-tag"></i> ${work.metadata.type}</small>
                        </div>
                        <span class="badge bg-light text-dark border">${date}</span>
                    </div>
                `;
                $list.append(html);
            });
        }
    },

    getUploadPageTemplate() {
        return `
            <div class="row justify-content-center animate__animated animate__fadeIn">
                <div class="col-md-8">
                    <div class="text-center mb-5">
                         <h2 class="font-heading">Upload & Convert</h2>
                         <p class="text-muted">Transform your Microsoft Word documents into structured digital archives.</p>
                    </div>
                    
                    <div class="upload-zone text-center mb-4" id="dropArea">
                        <input type="file" id="fileInput" class="d-none" accept=".docx">
                        <i class="bi bi-cloud-arrow-up display-1 text-secondary mb-3"></i>
                        <h4 class="mb-3">Drag & Drop or Click to Upload</h4>
                        <p class="text-muted small">Supports .docx files only</p>
                    </div>

                    <div id="uploadStatus" class="d-none">
                        <!-- Spinner and Details injected here -->
                    </div>
                </div>
            </div>
            
            <!-- Modal for Metadata Entry after conversion -->
            <div class="modal fade" id="metadataModal" tabindex="-1">
                <div class="modal-dialog modal-lg">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">Review & Save</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <div class="row">
                                <div class="col-md-6">
                                    <div class="mb-3">
                                        <label class="form-label">Title</label>
                                        <input type="text" class="form-control" id="meta-title">
                                    </div>
                                    <div class="mb-3">
                                        <label class="form-label">Author</label>
                                        <input type="text" class="form-control" id="meta-author">
                                    </div>
                                    <div class="mb-3">
                                        <label class="form-label">Type / Genre</label>
                                        <select class="form-select" id="meta-type">
                                            <option>Poem</option>
                                            <option>Essay</option>
                                            <option>Story</option>
                                            <option>Letter</option>
                                            <option>Reflection</option>
                                            <option>Other</option>
                                        </select>
                                    </div>
                                </div>
                                <div class="col-md-6">
                                    <label class="form-label">Preview Extracted Text</label>
                                    <div class="border rounded p-3 bg-light" id="preview-text" style="height: 200px; overflow-y: auto; font-size: 0.85rem;">
                                        <!-- Text preview -->
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                            <button type="button" class="btn btn-primary" id="btn-save-record">Save to Library</button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    getLibraryPageTemplate() {
        return `
            <div class="d-flex justify-content-between align-items-center mb-4">
                <h2 class="font-heading mb-0">Library</h2>
                <div class="d-flex gap-2">
                     <input type="text" class="form-control" placeholder="Search library..." id="library-search">
                     <select class="form-select w-auto" id="library-filter">
                        <option value="all">All Types</option>
                        <option>Poem</option>
                        <option>Essay</option>
                        <option>Story</option>
                     </select>
                </div>
            </div>
            
            <div class="row g-4" id="library-grid">
                <!-- Cards injected via JS -->
                 <div class="col-12 text-center py-5 text-muted loading-placeholder">
                    <div class="spinner-border text-primary" role="status"></div>
                </div>
            </div>
        `;
    },

    renderLibraryGrid(works) {
        const $grid = $('#library-grid');
        $grid.empty();

        if (works.length === 0) {
            $grid.html('<div class="col-12 text-center py-5 text-muted">No works found in the library.</div>');
            return;
        }

        works.forEach(work => {
            const canDelete = Auth.canModify(work);
            const deleteBtn = canDelete
                ? `<button class="btn btn-sm btn-link text-danger" onclick="app.deleteWork('${work.id}')"><i class="bi bi-trash"></i></button>`
                : '';

            const html = `
                <div class="col-md-3 col-sm-6">
                    <div class="card h-100 border-0 shadow-sm">
                        <div class="library-card-img">
                            <i class="bi bi-book"></i>
                        </div>
                        <div class="card-body">
                            <h5 class="card-title font-heading text-truncate">${work.metadata.title}</h5>
                            <p class="card-text text-muted small mb-2">${work.metadata.author}</p>
                             <span class="badge bg-secondary-subtle text-secondary rounded-pill">${work.metadata.type}</span>
                        </div>
                        <div class="card-footer bg-transparent border-0 d-flex justify-content-between p-3">
                             <button class="btn btn-sm btn-outline-primary" onclick="app.loadReader('${work.id}')">Read</button>
                             ${deleteBtn}
                        </div>
                    </div>
                </div>
            `;
            $grid.append(html);
        });
    },

    getReaderPageTemplate(work) {
        if (!work) return '<div class="alert alert-danger">Work not found.</div>';

        let contentHtml = '';
        if (work.rawHtml) {
            contentHtml = work.rawHtml;
        } else {
            // Fallback render from content array
            work.content.forEach(block => {
                if (block.type === 'heading') {
                    contentHtml += `<h${block.level || 2}>${block.text}</h${block.level || 2}>`;
                } else if (block.type === 'paragraph') {
                    contentHtml += `<p>${block.text}</p>`;
                } else if (block.type === 'list-item') {
                    contentHtml += `<li>${block.text}</li>`;
                }
            });
        }

        return `
            <div class="container animate__animated animate__fadeIn">
                <div class="mb-4 d-flex justify-content-between align-items-center">
                    <button class="btn btn-outline-secondary btn-sm" onclick="app.router.navigate('library')">
                        <i class="bi bi-arrow-left"></i> Back to Library
                    </button>
                    <div>
                         <span class="badge bg-light text-dark border me-2">${work.metadata.type}</span>
                         <span class="text-muted small">${new Date(work.metadata.convertedOn).toLocaleDateString()}</span>
                    </div>
                </div>
                
                <div class="text-center mb-5">
                    <h1 class="font-heading display-4 mb-3">${work.metadata.title}</h1>
                    <p class="lead text-muted fst-italic">by ${work.metadata.author}</p>
                    <hr class="w-25 mx-auto text-primary opacity-25">
                </div>
                
                <div class="reader-content bg-white p-5 rounded shadow-sm border">
                    ${contentHtml}
                </div>
                
                <div class="text-center mt-5 mb-5">
                     <button class="btn btn-light rounded-pill border" onclick="window.scrollTo({top: 0, behavior: 'smooth'})">Back to Top</button>
                </div>
            </div>
        `;
    },

    getAnalyticsPageTemplate() {
        return `
            <div class="row mb-4">
                 <div class="col-12"><h2 class="font-heading">Analytics</h2></div>
            </div>
            <div class="row g-4">
                <div class="col-md-6">
                    <div class="card shadow-sm border-0 h-100">
                        <div class="card-body">
                            <h5 class="card-title">Works by Type</h5>
                            <canvas id="chartTypes"></canvas>
                        </div>
                    </div>
                </div>
                 <div class="col-md-6">
                    <div class="card shadow-sm border-0 h-100">
                        <div class="card-body">
                            <h5 class="card-title">Storage Usage</h5>
                            <div class="d-flex align-items-center justify-content-center h-75 flex-column">
                                <h1 class="display-3 fw-bold" id="storage-used">0%</h1>
                                <p class="text-muted">of LocalStorage Quota (~5MB)</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    getAuthorsPageTemplate() {
        return `
            <div class="d-flex justify-content-between align-items-center mb-4">
                <h2 class="font-heading mb-0">Authors</h2>
                <button class="btn btn-primary" onclick="app.showAuthorModal()"><i class="bi bi-person-plus"></i> Add Author</button>
            </div>
            
            <div class="card shadow-sm border-0">
                <div class="card-body p-0">
                    <div class="table-responsive">
                        <table class="table table-hover align-middle mb-0">
                            <thead class="table-light">
                                <tr>
                                    <th class="ps-4">Name</th>
                                    <th>Relationship</th>
                                    <th>Genres</th>
                                    <th>Works</th>
                                    <th class="text-end pe-4">Actions</th>
                                </tr>
                            </thead>
                            <tbody id="authors-list-body">
                                <!-- Authors injected here -->
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <!-- Author Modal -->
            <div class="modal fade" id="authorModal" tabindex="-1">
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title" id="authorModalTitle">Add Author</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <input type="hidden" id="author-id">
                            <div class="mb-3">
                                <label class="form-label">Full Name</label>
                                <input type="text" class="form-control" id="author-name" required>
                            </div>
                            <div class="mb-3">
                                <label class="form-label">Relationship / Role</label>
                                <select class="form-select" id="author-role">
                                    <option>Self</option>
                                    <option>Spouse</option>
                                    <option>Child</option>
                                    <option>Parent</option>
                                    <option>Ancestor</option>
                                    <option>Friend</option>
                                    <option>Other</option>
                                    <option>Famous Author</option>
                                </select>
                            </div>
                             <div class="mb-3">
                                <label class="form-label">Primary Genres (comma separated)</label>
                                <input type="text" class="form-control" id="author-genres" placeholder="e.g. Poetry, Fiction">
                            </div>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                            <button type="button" class="btn btn-primary" id="btn-save-author">Save Author</button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    renderAuthorsList(authors, works) {
        const $tbody = $('#authors-list-body');
        $tbody.empty();

        if (authors.length === 0) {
            $tbody.html('<tr><td colspan="5" class="text-center py-4 text-muted">No authors added yet.</td></tr>');
            return;
        }

        authors.forEach(author => {
            // Calculate linked works
            const workCount = works.filter(w => w.metadata.author === author.name).length;

            const html = `
                <tr>
                    <td class="ps-4 fw-bold">${author.name}</td>
                    <td><span class="badge bg-light text-dark border">${author.role}</span></td>
                    <td>${author.genres || '-'}</td>
                    <td>${workCount}</td>
                    <td class="text-end pe-4">
                        <button class="btn btn-sm btn-outline-primary me-1" onclick="app.editAuthor('${author.id}')"><i class="bi bi-pencil"></i></button>
                        <button class="btn btn-sm btn-outline-danger" onclick="app.deleteAuthor('${author.id}')"><i class="bi bi-trash"></i></button>
                    </td>
                </tr>
            `;
            $tbody.append(html);
        });
    },

    getSettingsPageTemplate() {
        return `
            <div class="row justify-content-center">
                <div class="col-md-8">
                    <h2 class="font-heading mb-4">Settings</h2>
                    
                    <div class="card shadow-sm border-0 mb-4">
                        <div class="card-header bg-transparent fw-bold py-3">Preferences</div>
                        <div class="card-body">
                             <div class="mb-3 d-flex justify-content-between align-items-center">
                                <label class="form-label mb-0">Theme Mode</label>
                                <div class="btn-group" role="group">
                                    <button type="button" class="btn btn-outline-secondary btn-sm" onclick="app.setTheme('light')"><i class="bi bi-sun"></i> Light</button>
                                    <button type="button" class="btn btn-outline-secondary btn-sm" onclick="app.setTheme('dark')"><i class="bi bi-moon"></i> Dark</button>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div class="card shadow-sm border-0 mb-4">
                        <div class="card-header bg-transparent fw-bold py-3">Data Management</div>
                        <div class="card-body">
                             <div class="mb-3">
                                <label class="form-label d-block">Backup Library</label>
                                <button class="btn btn-outline-success" onclick="app.exportLibrary()"><i class="bi bi-download"></i> Download JSON Backup</button>
                                <div class="form-text text-muted">Save a complete copy of your library and authors to your computer.</div>
                            </div>
                            <hr>
                            <div class="mb-3">
                                <label class="form-label d-block">Restore Library</label>
                                <input type="file" id="import-file" class="form-control mb-2" accept=".json">
                                <button class="btn btn-outline-primary" onclick="app.importLibrary()"><i class="bi bi-upload"></i> Restore from JSON</button>
                                <div class="form-text text-muted">Warning: This may overwrite existing matching data.</div>
                            </div>
                        </div>
                    </div>

                    <div class="card shadow-sm border-0 border-danger">
                        <div class="card-header bg-danger-subtle text-danger fw-bold py-3">Danger Zone</div>
                        <div class="card-body">
                            <p class="text-muted small">Irreversible actions.</p>
                            <button class="btn btn-danger" onclick="app.clearAllData()"><i class="bi bi-trash"></i> Clear All Data</button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }
};
