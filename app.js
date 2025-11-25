// In-memory storage
let surveys = [];
let responses = [];
let currentSurvey = null;
let fieldCounter = 0;
let qrCodeInstance = null;

// Initialize app
function init() {
    const hash = window.location.hash;
    
    if (hash.startsWith('#survey/')) {
        // User view - show survey form
        const surveyId = hash.replace('#survey/', '');
        loadSurveyForm(surveyId);
    } else {
        // Admin view
        showAdminPanel();
        // Add initial field
        addField();
    }
}

// Show admin panel
function showAdminPanel() {
    document.getElementById('adminPanel').classList.remove('hidden');
    document.getElementById('userPanel').classList.add('hidden');
}

// Show user panel
function showUserPanel() {
    document.getElementById('adminPanel').classList.add('hidden');
    document.getElementById('userPanel').classList.remove('hidden');
}

// Add field to form builder
function addField() {
    fieldCounter++;
    const fieldBuilder = document.getElementById('fieldBuilder');
    const fieldId = 'field_' + fieldCounter;
    
    const fieldDiv = document.createElement('div');
    fieldDiv.className = 'field-item';
    fieldDiv.id = fieldId;
    fieldDiv.innerHTML = `
        <div class="form-group" style="margin-bottom: 0;">
            <input type="text" class="form-control field-name" placeholder="Tên trường" required>
        </div>
        <div class="form-group" style="margin-bottom: 0;">
            <select class="form-control field-type" onchange="handleFieldTypeChange('${fieldId}')">
                <option value="text">Text</option>
                <option value="email">Email</option>
                <option value="number">Number</option>
                <option value="textarea">Textarea</option>
                <option value="multiple_choice">Multiple Choice</option>
            </select>
        </div>
        <button type="button" class="btn btn-danger btn-small" onclick="removeField('${fieldId}')">
            <i class="fas fa-trash"></i>
        </button>
        <div class="option-input hidden" id="options_${fieldId}">
            <label class="form-label">Các Lựa Chọn (mỗi dòng một lựa chọn):</label>
            <textarea class="form-control field-options" rows="3" placeholder="Lựa chọn 1\nLựa chọn 2\nLựa chọn 3"></textarea>
        </div>
    `;
    
    fieldBuilder.appendChild(fieldDiv);
}

// Handle field type change
function handleFieldTypeChange(fieldId) {
    const fieldDiv = document.getElementById(fieldId);
    const typeSelect = fieldDiv.querySelector('.field-type');
    const optionsDiv = fieldDiv.querySelector(`#options_${fieldId}`);
    
    if (typeSelect.value === 'multiple_choice') {
        optionsDiv.classList.remove('hidden');
    } else {
        optionsDiv.classList.add('hidden');
    }
}

// Remove field
function removeField(fieldId) {
    const field = document.getElementById(fieldId);
    if (field) {
        field.remove();
    }
}

// Generate unique ID
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// Create survey
function createSurvey() {
    const title = document.getElementById('surveyTitle').value.trim();
    
    if (!title) {
        alert('Vui lòng nhập tiêu đề khảo sát!');
        return;
    }
    
    const fieldItems = document.querySelectorAll('.field-item');
    if (fieldItems.length === 0) {
        alert('Vui lòng thêm ít nhất một trường!');
        return;
    }
    
    const fields = [];
    let valid = true;
    
    fieldItems.forEach((item) => {
        const name = item.querySelector('.field-name').value.trim();
        const type = item.querySelector('.field-type').value;
        
        if (!name) {
            valid = false;
            return;
        }
        
        const field = {
            id: generateId(),
            name: name,
            type: type,
            required: true
        };
        
        if (type === 'multiple_choice') {
            const optionsText = item.querySelector('.field-options').value.trim();
            if (!optionsText) {
                valid = false;
                return;
            }
            field.options = optionsText.split('\n').map(opt => opt.trim()).filter(opt => opt);
        }
        
        fields.push(field);
    });
    
    if (!valid) {
        alert('Vui lòng điền đầy đủ thông tin cho tất cả các trường!');
        return;
    }
    
    const survey = {
        id: generateId(),
        title: title,
        fields: fields,
        createdAt: new Date().toISOString()
    };
    
    surveys.push(survey);
    currentSurvey = survey;
    
    // Show survey created card
    document.getElementById('createSurveyCard').classList.add('hidden');
    document.getElementById('surveyCreatedCard').classList.remove('hidden');
    document.getElementById('responsesCard').classList.remove('hidden');
    
    // Generate and display QR code
    displaySurveyLink();
    generateQRCode();
    
    // Update responses table headers
    updateResponsesTable();
}

// Display survey link
function displaySurveyLink() {
    const surveyUrl = window.location.origin + window.location.pathname + '#survey/' + currentSurvey.id;
    document.getElementById('surveyLink').textContent = surveyUrl;
}

// Generate QR Code
function generateQRCode() {
    const qrContainer = document.getElementById('qrcode');
    qrContainer.innerHTML = '';
    
    const surveyUrl = window.location.origin + window.location.pathname + '#survey/' + currentSurvey.id;
    
    qrCodeInstance = new QRCode(qrContainer, {
        text: surveyUrl,
        width: 256,
        height: 256,
        colorDark: '#22c55e',
        colorLight: '#ffffff',
        correctLevel: QRCode.CorrectLevel.H
    });
}

// Copy survey link
function copyLink() {
    const linkText = document.getElementById('surveyLink').textContent;
    
    // Create temporary textarea
    const textarea = document.createElement('textarea');
    textarea.value = linkText;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    
    try {
        document.execCommand('copy');
        alert('Đã sao chép link!');
    } catch (err) {
        alert('Không thể sao chép. Vui lòng sao chép thủ công.');
    }
    
    document.body.removeChild(textarea);
}

// Download QR Code
function downloadQR() {
    const canvas = document.querySelector('#qrcode canvas');
    if (!canvas) return;
    
    const url = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = 'qr-code-survey.png';
    link.href = url;
    link.click();
}

// Regenerate QR Code
function regenerateQR() {
    generateQRCode();
    alert('Đã tạo lại QR Code!');
}

// Create new survey
function createNewSurvey() {
    if (confirm('Bạn có chắc muốn tạo khảo sát mới? Khảo sát hiện tại sẽ được thay thế.')) {
        // Reset form
        document.getElementById('surveyTitle').value = '';
        document.getElementById('fieldBuilder').innerHTML = '';
        fieldCounter = 0;
        addField();
        
        // Show create card
        document.getElementById('createSurveyCard').classList.remove('hidden');
        document.getElementById('surveyCreatedCard').classList.add('hidden');
        document.getElementById('responsesCard').classList.add('hidden');
        
        // Keep old survey data
        currentSurvey = null;
    }
}

// Load survey form for users
function loadSurveyForm(surveyId) {
    const survey = surveys.find(s => s.id === surveyId);
    
    if (!survey) {
        alert('Khảo sát không tồn tại!');
        window.location.hash = '';
        location.reload();
        return;
    }
    
    showUserPanel();
    document.getElementById('formTitle').textContent = survey.title;
    
    const formFields = document.getElementById('formFields');
    formFields.innerHTML = '';
    
    survey.fields.forEach(field => {
        const fieldDiv = document.createElement('div');
        fieldDiv.className = 'form-group';
        
        let fieldHTML = `
            <label class="form-label">
                ${field.name}
                ${field.required ? '<span class="required">*</span>' : ''}
            </label>
        `;
        
        switch (field.type) {
            case 'text':
                fieldHTML += `<input type="text" class="form-control" name="${field.id}" ${field.required ? 'required' : ''}>`;
                break;
            case 'email':
                fieldHTML += `<input type="email" class="form-control" name="${field.id}" ${field.required ? 'required' : ''}>`;
                break;
            case 'number':
                fieldHTML += `<input type="number" class="form-control" name="${field.id}" ${field.required ? 'required' : ''}>`;
                break;
            case 'textarea':
                fieldHTML += `<textarea class="form-control" name="${field.id}" rows="4" ${field.required ? 'required' : ''}></textarea>`;
                break;
            case 'multiple_choice':
                fieldHTML += `<select class="form-control" name="${field.id}" ${field.required ? 'required' : ''}>`;
                fieldHTML += '<option value="">Chọn một lựa chọn...</option>';
                field.options.forEach(option => {
                    fieldHTML += `<option value="${option}">${option}</option>`;
                });
                fieldHTML += '</select>';
                break;
        }
        
        fieldDiv.innerHTML = fieldHTML;
        formFields.appendChild(fieldDiv);
    });
    
    // Setup form submission
    const form = document.getElementById('surveyForm');
    form.onsubmit = function(e) {
        e.preventDefault();
        submitResponse(surveyId);
    };
}

// Submit response
function submitResponse(surveyId) {
    const survey = surveys.find(s => s.id === surveyId);
    if (!survey) return;
    
    const formData = new FormData(document.getElementById('surveyForm'));
    const data = {};
    
    survey.fields.forEach(field => {
        data[field.name] = formData.get(field.id) || '';
    });
    
    const response = {
        id: generateId(),
        surveyId: surveyId,
        data: data,
        timestamp: new Date().toISOString()
    };
    
    responses.push(response);
    
    // Show success message
    document.getElementById('surveyForm').classList.add('hidden');
    document.getElementById('successMessage').classList.remove('hidden');
    
    // Update admin dashboard if survey is current
    if (currentSurvey && currentSurvey.id === surveyId) {
        updateResponsesTable();
    }
}

// Fill another response
function fillAnother() {
    document.getElementById('surveyForm').reset();
    document.getElementById('surveyForm').classList.remove('hidden');
    document.getElementById('successMessage').classList.add('hidden');
}

// Update responses table
function updateResponsesTable() {
    if (!currentSurvey) return;
    
    const surveyResponses = responses.filter(r => r.surveyId === currentSurvey.id);
    
    // Update total count
    document.getElementById('totalResponses').textContent = surveyResponses.length;
    
    // Update table headers
    const thead = document.querySelector('#responsesTable thead tr');
    thead.innerHTML = '<th>Thời Gian</th>';
    currentSurvey.fields.forEach(field => {
        thead.innerHTML += `<th>${field.name}</th>`;
    });
    thead.innerHTML += '<th>Hành Động</th>';
    
    // Update table body
    const tbody = document.getElementById('responsesBody');
    tbody.innerHTML = '';
    
    if (surveyResponses.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="${currentSurvey.fields.length + 2}" style="text-align: center; color: var(--color-text-secondary);">
                    Chưa có phản hồi nào
                </td>
            </tr>
        `;
        return;
    }
    
    surveyResponses.reverse().forEach(response => {
        const row = document.createElement('tr');
        
        // Timestamp
        const timestamp = new Date(response.timestamp);
        const timeStr = timestamp.toLocaleString('vi-VN');
        row.innerHTML = `<td>${timeStr}</td>`;
        
        // Response data
        currentSurvey.fields.forEach(field => {
            const value = response.data[field.name] || '-';
            row.innerHTML += `<td>${value}</td>`;
        });
        
        // Actions
        row.innerHTML += `
            <td>
                <button class="btn btn-danger btn-small" onclick="deleteResponse('${response.id}')">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        `;
        
        tbody.appendChild(row);
    });
}

// Delete response
function deleteResponse(responseId) {
    if (confirm('Bạn có chắc muốn xóa phản hồi này?')) {
        const index = responses.findIndex(r => r.id === responseId);
        if (index !== -1) {
            responses.splice(index, 1);
            updateResponsesTable();
        }
    }
}

// Clear all responses
function clearAllResponses() {
    if (!currentSurvey) return;
    
    if (confirm('Bạn có chắc muốn xóa TẤT CẢ phản hồi? Hành động này không thể hoàn tác!')) {
        responses = responses.filter(r => r.surveyId !== currentSurvey.id);
        updateResponsesTable();
    }
}

// Export to CSV
function exportCSV() {
    if (!currentSurvey) return;
    
    const surveyResponses = responses.filter(r => r.surveyId === currentSurvey.id);
    
    if (surveyResponses.length === 0) {
        alert('Không có dữ liệu để xuất!');
        return;
    }
    
    // Build CSV content
    let csv = '\uFEFF'; // UTF-8 BOM for Excel compatibility
    
    // Headers
    const headers = ['Thời Gian'];
    currentSurvey.fields.forEach(field => {
        headers.push(field.name);
    });
    csv += headers.map(h => `"${h}"`).join(',') + '\n';
    
    // Data rows
    surveyResponses.forEach(response => {
        const row = [];
        
        // Timestamp
        const timestamp = new Date(response.timestamp);
        row.push(timestamp.toLocaleString('vi-VN'));
        
        // Response data
        currentSurvey.fields.forEach(field => {
            const value = response.data[field.name] || '';
            // Escape quotes and wrap in quotes
            row.push(`"${String(value).replace(/"/g, '""')}"`);
        });
        
        csv += row.join(',') + '\n';
    });
    
    // Download CSV
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `survey-responses-${Date.now()}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// Initialize on page load
window.addEventListener('load', init);
window.addEventListener('hashchange', init);