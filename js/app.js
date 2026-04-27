// Application Logic for CV Maker

// Update the live preview
function updatePreview() {
    try {
        const rawEn = document.getElementById('raw-text-en').value;
        const parsedEn = parseCVText(rawEn);
        renderPage(parsedEn, 'en');
    } catch (e) {
        console.error("Preview render error:", e);
    }
}

function renderPage(parsedData, prefix) {
    // Strip any AI placeholder text like [No dates provided] or [University Name]
    const clean = (str) => {
        if(!str) return '';
        let cleaned = str.replace(/\[[^\]]*\]/g, '').trim();
        if(cleaned.toLowerCase() === 'none' || cleaned === '• None' || cleaned === '•') return '';
        return cleaned;
    };

    // Header Name & Title
    document.getElementById(`${prefix}-cv-name`).innerText = clean(parsedData.name) || (prefix === 'en' ? 'YOUR NAME' : 'الاسم');
    document.getElementById(`${prefix}-cv-title`).innerText = clean(parsedData.title) || (prefix === 'en' ? 'Professional Title' : 'المسمى الوظيفي');

    // Contact Info (Only display what is provided)
    let displayPhone1 = parsedData.phone1 || '';
    let displayPhone2 = parsedData.phone2 || '';
    let displayEmail1 = parsedData.email || '';
    let displayEmail2 = ''; 

    const setContact = (id, val) => {
        const el = document.getElementById(id);
        if(!el) return;
        if (val) {
            const valSpan = el.querySelector('.val');
            if(valSpan) valSpan.innerText = val;
            el.classList.remove('hidden');
        } else {
            el.classList.add('hidden');
        }
    };

    setContact(`${prefix}-out-location`, parsedData.location);
    setContact(`${prefix}-out-phone1`, displayPhone1);
    setContact(`${prefix}-out-phone2`, displayPhone2);
    setContact(`${prefix}-out-email`, displayEmail1);
    setContact(`${prefix}-out-email2`, displayEmail2);
    setContact(`${prefix}-out-iqama`, parsedData.iqama ? (prefix === 'en' ? 'Iqama No: ' : 'رقم الإقامة: ') + parsedData.iqama : '');
    setContact(`${prefix}-out-nationality`, parsedData.nationality ? (prefix === 'en' ? 'Nationality: ' : 'الجنسية: ') + parsedData.nationality : '');
    setContact(`${prefix}-out-linkedin`, parsedData.linkedin);
    setContact(`${prefix}-out-portfolio`, parsedData.portfolio);

    // Summary
    const elSummary = document.getElementById(`${prefix}-cv-summary`);
    const secSummary = document.getElementById(`${prefix}-sec-summary`);
    if (parsedData.summary) {
        elSummary.innerText = clean(parsedData.summary);
        secSummary.style.display = 'block';
    } else {
        secSummary.style.display = 'none';
    }

    // Experience
    const elExp = document.getElementById(`${prefix}-cv-experience`);
    const secExp = document.getElementById(`${prefix}-sec-experience`);
    if (parsedData.experience && parsedData.experience.length > 0) {
        elExp.innerHTML = parsedData.experience.map(exp => `
            <div class="exp-item">
                <div class="exp-title">${clean(exp.title)}</div>
                <div class="exp-meta">${clean(exp.meta)}</div>
                <div class="exp-desc">
                    <ul style="${prefix === 'ar' ? 'margin-right:20px; margin-left:0;' : ''}">
                        ${exp.points ? exp.points.filter(p => clean(p)).map(p => `<li>${clean(p)}</li>`).join('') : ''}
                    </ul>
                </div>
            </div>
        `).join('');
        secExp.style.display = 'block';
    } else {
        secExp.style.display = 'none';
    }

    // Education
    const elEdu = document.getElementById(`${prefix}-cv-education`);
    const secEdu = document.getElementById(`${prefix}-sec-education`);
    if (parsedData.education && parsedData.education.length > 0) {
        elEdu.innerHTML = parsedData.education.map(edu => `
            <div class="exp-item" style="margin-bottom:10px;">
                <div class="exp-title" style="font-size:0.95rem;">${edu.title}</div>
                <div class="exp-meta" style="font-size:0.8rem; margin:0;">${edu.meta}</div>
            </div>
        `).join('');
        secEdu.style.display = 'block';
    } else {
        secEdu.style.display = 'none';
    }

    // Certifications
    const elCert = document.getElementById(`${prefix}-cv-certifications`);
    const secCert = document.getElementById(`${prefix}-sec-certifications`);
    if (parsedData.certifications && parsedData.certifications.length > 0) {
        const validCerts = parsedData.certifications.filter(c => clean(c.title));
        if(validCerts.length > 0) {
            elCert.innerHTML = validCerts.map(cert => `
                <div style="margin-bottom:5px;">• ${clean(cert.title)}</div>
            `).join('');
            secCert.style.display = 'block';
        } else {
            secCert.style.display = 'none';
        }
    } else {
        secCert.style.display = 'none';
    }

    // Skills
    const elSkills = document.getElementById(`${prefix}-cv-skills`);
    const secSkills = document.getElementById(`${prefix}-sec-skills`);
    if (parsedData.skills && parsedData.skills.length > 0) {
        const validSkills = parsedData.skills.filter(s => clean(s));
        if(validSkills.length > 0) {
            elSkills.innerHTML = `
                <ul class="skill-list" style="${prefix === 'ar' ? 'padding:0;' : ''}">
                    ${validSkills.map(s => `<li>${clean(s)}</li>`).join('')}
                </ul>
            `;
            secSkills.style.display = 'block';
        } else {
            secSkills.style.display = 'none';
        }
    } else {
        secSkills.style.display = 'none';
    }
}

// Wrapper to be called from the text area - only updates preview, no auto-translate
function processText() {
    updatePreview();
}

// Auto-translate using free Google Translate endpoint (POST method is much faster)
async function autoTranslate() {
    const rawEn = document.getElementById('raw-text-en').value;
    if(!rawEn.trim()) return;

    const arBox = document.getElementById('raw-text-ar');
    const btn = document.querySelector('button[onclick="autoTranslate()"]');
    
    if(btn) {
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Translating...';
        btn.disabled = true;
    }

    try {
        const url = "https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=ar&dt=t";
        const res = await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded"
            },
            body: "q=" + encodeURIComponent(rawEn)
        });
        
        const json = await res.json();
        let translatedText = "";
        
        if(json && json[0]) {
            json[0].forEach(item => {
                if(item[0]) translatedText += item[0];
            });
            // Force line breaks for icons to maintain structure
            translatedText = translatedText.replace(/🆔/g, '\n🆔').replace(/🏳️/g, '\n🏳️').replace(/📍/g, '\n📍').replace(/📞/g, '\n📞').replace(/📧/g, '\n📧');
        }

        arBox.value = translatedText;
        updatePreview(); // Update preview directly
    } catch(e) {
        console.error("Translation error:", e);
        alert("Free Translation failed. Please check your connection.");
    } finally {
        if(btn) {
            btn.innerHTML = '<i class="fas fa-language"></i> Auto-Translate';
            btn.disabled = false;
        }
    }
}

// Handle Photo Upload
function handlePhotoUpload(event) {
    const file = event.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            document.getElementById('en-cv-photo').src = e.target.result;
            document.getElementById('en-cv-photo').style.display = 'block';
            
            document.getElementById('ar-cv-photo').src = e.target.result;
            document.getElementById('ar-cv-photo').style.display = 'block';
        };
        reader.readAsDataURL(file);
    }
}

// PDF Download - captures each page separately = exact 2 pages guaranteed
async function downloadPDF() {
    const btn = document.querySelector('button[onclick="downloadPDF()"]');
    if(btn) { btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Generating PDF...'; btn.disabled = true; }

    try {
        // Wait for images to render (if any, like profile photo)
        await new Promise(r => setTimeout(r, 400));

        const canvasOpts = {
            scale: 2,
            useCORS: false,
            allowTaint: true,
            logging: false,
            backgroundColor: '#ffffff',
            width: document.getElementById('page-en').offsetWidth,
            height: document.getElementById('page-en').offsetHeight
        };

        // Build exact 2-page A4 PDF using capture & jsPDF
        const h2c = window.html2canvas || html2canvas;
        if (!h2c) throw new Error("html2canvas library not found.");

        // Capture English page
        const canvas1 = await h2c(document.getElementById('page-en'), canvasOpts);

        // Build exact 1-page A4 PDF using jsPDF
        let pdf;
        if (window.jspdf && window.jspdf.jsPDF) {
            pdf = new window.jspdf.jsPDF('p', 'mm', 'a4');
        } else if (window.jsPDF) {
            pdf = new window.jsPDF('p', 'mm', 'a4');
        } else {
            throw new Error("PDF library (jsPDF) not found.");
        }

        // Page 1 - English
        pdf.addImage(canvas1.toDataURL('image/jpeg', 0.97), 'JPEG', 0, 0, 210, 297);
        pdf.save('CarePro_CV.pdf');

    } catch(e) {
        console.error('PDF Error:', e);
        alert('PDF failed: ' + e.message);
    } finally {
        if(btn) { btn.innerHTML = '<i class="fas fa-download"></i> Download PDF (2 Pages)'; btn.disabled = false; }
    }
}

// Enhance CV text using AI (via Netlify Proxy)
async function enhanceWithAI() {
    const rawEn = document.getElementById('raw-text-en').value.trim();
    if(!rawEn) {
        alert('Please paste your English CV text first.');
        return;
    }

    const btn = document.getElementById('ai-enhance-btn');
    const status = document.getElementById('ai-status');
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Performing Magic...';
    btn.disabled = true;
    status.style.display = 'block';
    status.style.color = '#6c3483';
    status.textContent = '🤖 Faizan is rewriting your CV professionally...';
    
    const prompt = `You are a world-class professional CV writer. Your goal is to take the provided raw CV text and rewrite it to be extremely professional, impactful, and clear.
 
- STRICT RULES:
- 1. NO FAKE INFORMATION: Do NOT add jobs, skills, or education that the user did not provide.
- 2. PROFESSIONAL ENHANCEMENT: Improve the language, fix grammar, and use strong action verbs (e.g., "Coordinated", "Managed", "Implemented").
- 3. CONCISE BUT DETAILED: Make the descriptions rich and professional based ONLY on the user's provided experience.
- 4. FORMATTING: Ensure the output follows the structured format below so the app can parse it correctly.
- 5. NO PLACEHOLDERS: If dates or details are missing, leave them clean or use "Present" if applicable, but do not invent company names or universities.
- 6. EXPAND RESPONSIBILITIES: If a user mentions a job title, you may expand on the *professional way* to describe those specific duties, but do not invent achievements they didn't claim.
 
- STRUCTURE (FOLLOW THIS EXACTLY):
- [Full Name]
- [Professional Title]
- 📍 [Location]
- 🆔 Iqama No: [Number if provided]
- 🏳️ Nationality: [Nationality if provided]
- 📞 [Phone Number]
- 📧 [Email Address]
- 
- PROFESSIONAL SUMMARY
- [A professional 2-3 sentence summary of the user's career]
- 
- WORK EXPERIENCE
- [Job Title]
- [Company Name]
- [Date Range | Location]
- • [Professional Bullet Point 1]
- • [Professional Bullet Point 2]
- [etc...]
- 
- EDUCATION
- [Degree]
- [University]
- [Year]
- 
- SKILLS
- • [Skill 1]
- • [Skill 2]
- [etc...]
- 
- Now, professionally rewrite this raw text. STAY TRUE TO THE FACTS:
${rawEn}`;

    try {
        const response = await fetch('/api/ai-enhance', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ prompt: prompt })
        });

        const data = await response.json();
        if(data.error) throw new Error(data.error);

        const enhancedText = data.choices[0].message.content;
        document.getElementById('raw-text-en').value = enhancedText;
        updatePreview();

        status.textContent = '✅ Enhanced!';

        status.style.color = '#27ae60';
        status.textContent = '🎉 Done! CV enhanced & translated!';
        setTimeout(() => status.style.display = 'none', 4000);

    } catch(e) {
        status.style.color = '#e74c3c';
        status.textContent = '❌ Error: ' + (e.message || 'Check internet connection');
        console.error(e);
    } finally {
        btn.innerHTML = '<i class="fas fa-magic"></i> ✨ Faizan\'s Magic';
        btn.disabled = false;
    }
}

// Layout Switching
function setLayout(layoutName, btn) {
    const container = document.getElementById('cv-preview-container');
    container.className = 'layout-' + layoutName;

    // Update active button
    const buttons = btn.parentElement.querySelectorAll('.btn');
    buttons.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    
    updatePreview();
}

// Initial setup
window.onload = () => {
    updatePreview();
};
