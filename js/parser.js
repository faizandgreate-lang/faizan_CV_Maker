/**
 * Smart Text Parser Engine
 * Analyzes the raw pasted text and extracts sections
 */

function parseCVText(rawText) {
    const parsed = {
        name: '',
        title: '',
        location: '',
        phone1: '',
        phone2: '', // Phone1 and Email are handled by fixed fields
        email: '',
        linkedin: '',
        portfolio: '',
        summary: '',
        experience: [],
        education: [],
        certifications: [],
        skills: [],
        iqama: '',
        nationality: ''
    };

    if (!rawText || rawText.trim() === '') return parsed;

    // Split and basic cleanup
    let rawLines = rawText.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    
    // Skip AI conversational garbage at start
    let startIndex = 0;
    while(startIndex < rawLines.length) {
        const lower = rawLines[startIndex].toLowerCase();
        if(lower.includes("here") || lower.includes("sure") || lower.includes("generate") || lower.includes("reference") || rawLines[startIndex].match(/^[—\-_=]{3,}$/)) {
            startIndex++;
        } else {
            break;
        }
    }
    rawLines = rawLines.slice(startIndex);

    // Strip bold/italic markdown for processing but preserve standard text
    const lines = rawLines.map(l => l.replace(/^#+\s*/, '').replace(/\*\*/g, '').trim());
    
    // 1. Extract Header Info (Usually the first few lines before the first separator or header)
    let headerIndex = 0;
    for(let i=0; i<lines.length; i++) {
        const upper = lines[i].toUpperCase();
        if(lines[i].match(/^[—\-_=]{3,}$/) || lines[i].includes('⸻') || upper.includes('PROFESSIONAL SUMMARY') || upper.includes('SUMMARY') || lines[i].includes('الملخص')) {
            break;
        }
        
        const line = lines[i];
        if(i === 0) parsed.name = line;
        else if(i === 1) parsed.title = line;
        else if(line.includes('📍') || line.toLowerCase().includes('address')) {
            parsed.location = line.replace('📍', '').replace(/address:?/i, '').trim();
        }
        else if(line.includes('📞') || line.includes('📱') || line.toLowerCase().includes('mobile') || line.toLowerCase().includes('phone') || line.match(/(?:\+|00)?\d[\d\s\-\(\)]{7,15}\d/)) {
            // Check if it's not a date range like 2018 - 2020
            if(!line.includes('201') && !line.includes('202')) {
                const phoneStr = line.replace(/[📞📱]/g, '').replace(/mobile:?/i, '').replace(/phone:?/i, '').trim();
                // Handle multiple numbers separated by slash or comma
                if(phoneStr.includes('/') || phoneStr.includes(',')) {
                    const parts = phoneStr.split(/[\/,]/).map(p => p.trim());
                    parsed.phone1 = parts[0];
                    parsed.phone2 = parts[1];
                } else if(!parsed.phone1) {
                    parsed.phone1 = phoneStr;
                } else {
                    parsed.phone2 = phoneStr;
                }
            }
        }
        else if(line.includes('📧') || line.includes('@')) {
            parsed.email = line.replace('📧', '').trim();
        }
        else if(line.includes('🆔') || line.toLowerCase().includes('iqama') || line.includes('إقامة')) {
            parsed.iqama = line.replace(/🆔/g, '').replace(/iqama/gi, '').replace(/no:?/gi, '').replace(/رقم الإقامة:?/g, '').replace(/الإقامة:?/g, '').replace(/:/g, '').trim();
        }
        else if(line.includes('🏳️') || line.toLowerCase().includes('nationality') || line.includes('الجنسية')) {
            parsed.nationality = line.replace(/🏳️/g, '').replace(/nationality/gi, '').replace(/الجنسية/g, '').replace(/:/g, '').trim();
        }
        else if(line.includes('🔗') || line.toLowerCase().includes('linkedin')) parsed.linkedin = line.replace('🔗', '').trim();
        else if(line.includes('🌐') || line.toLowerCase().includes('portfolio')) parsed.portfolio = line.replace('🌐', '').trim();
        
        headerIndex++;
    }

    // 2. Identify Sections
    // A simple state machine to parse the rest of the document
    let currentSection = '';
    let currentBlock = [];

    const processBlock = (section, blockLines) => {
        if(blockLines.length === 0) return;
        
        if(section === 'summary') {
            parsed.summary = blockLines.join(' ');
        } 
        else if (section === 'experience') {
            // Attempt to group experience items
            // Assuming an experience item starts with a non-bullet line that looks like a title
            let expItem = { title: '', meta: '', points: [] };
            blockLines.forEach(line => {
                // Handle cases where AI might smash multiple bullets into one line with |
                if(line.includes(' | •')) {
                    const parts = line.split(' | ');
                    parts.forEach(p => {
                        if(p.trim().startsWith('•') || p.trim().startsWith('*') || p.trim().startsWith('-')) {
                            expItem.points.push(p.replace(/^[•|*|-]\s*/, '').trim());
                        } else if(expItem.meta === '') {
                            expItem.meta = p.trim();
                        }
                    });
                }
                else if(line.startsWith('•') || line.startsWith('*') || line.startsWith('-')) {
                    expItem.points.push(line.replace(/^[•|*|-]\s*/, '').trim());
                } else {
                    // If we already have points, it means we hit a NEW job title
                    if(expItem.points.length > 0) {
                        parsed.experience.push({...expItem});
                        expItem = { title: line, meta: '', points: [] };
                    } else if (expItem.title === '') {
                        expItem.title = line;
                    } else {
                        expItem.meta += (expItem.meta ? ' | ' : '') + line;
                    }
                }
            });
            if(expItem.title) parsed.experience.push(expItem);
        }
        else if (section === 'education' || section === 'certifications') {
            // Simple line-by-line grouping
            let eduItem = { title: '', meta: '' };
            blockLines.forEach(line => {
                if(line.startsWith('*') || line.startsWith('-')) {
                    parsed[section].push({ title: line.replace(/^[*|-]\s*/, ''), meta: '' });
                } else if(eduItem.title === '') {
                    eduItem.title = line;
                } else {
                    eduItem.meta = line;
                    parsed[section].push({...eduItem});
                    eduItem = { title: '', meta: '' };
                }
            });
            if(eduItem.title) parsed[section].push(eduItem);
        }
        else if (section === 'skills') {
            blockLines.forEach(line => {
                const clean = line.replace(/^[*|-]\s*/, '').trim();
                if(clean) parsed.skills.push(clean);
            });
        }
    };

    for(let i=headerIndex; i<lines.length; i++) {
        const line = lines[i];
        if(line.includes('⸻') || line.match(/^[—\-_=]{3,}$/)) continue; // Skip separators

        const upper = line.toUpperCase();
        
        if(upper.includes('PROFESSIONAL SUMMARY') || upper === 'SUMMARY' || line.includes('الملخص المهني')) {
            processBlock(currentSection, currentBlock);
            currentSection = 'summary';
            currentBlock = [];
        }
        else if(upper.includes('WORK EXPERIENCE') || upper === 'EXPERIENCE' || line.includes('الخبرات العملية') || line.includes('الخبرة')) {
            processBlock(currentSection, currentBlock);
            currentSection = 'experience';
            currentBlock = [];
        }
        else if(upper.includes('EDUCATION') || line.includes('التعليم') || line.includes('المؤهلات العلمية')) {
            processBlock(currentSection, currentBlock);
            currentSection = 'education';
            currentBlock = [];
        }
        else if(upper.includes('CERTIFICATIONS') || line.includes('الشهادات')) {
            processBlock(currentSection, currentBlock);
            currentSection = 'certifications';
            currentBlock = [];
        }
        else if(upper.includes('KEY SKILLS') || upper === 'SKILLS' || upper.includes('TECHNICAL SKILLS') || line.includes('المهارات')) {
            processBlock(currentSection, currentBlock);
            currentSection = 'skills';
            currentBlock = [];
        }
        else if(upper.includes('CERTIFICATIONS') || upper.includes('CERTIFICATES') || line.includes('الشهادات')) {
            processBlock(currentSection, currentBlock);
            currentSection = 'certifications';
            currentBlock = [];
        }
        else if(upper.includes('PROJECTS') || line.includes('المشاريع')) {
            processBlock(currentSection, currentBlock);
            currentSection = 'certifications'; // reuse cert block for display
            currentBlock = [];
        }
        else if(upper.includes('ACHIEVEMENTS') || upper.includes('AWARDS') || line.includes('الإنجازات') || line.includes('الجوائز')) {
            processBlock(currentSection, currentBlock);
            currentSection = 'certifications';
            currentBlock = [];
        }
        else if(upper.includes('LANGUAGES') || line.includes('اللغات')) {
            processBlock(currentSection, currentBlock);
            currentSection = 'skills'; // render as skill tags
            currentBlock = [];
        }
        else if(upper.includes('VOLUNTEER') || upper.includes('AFFILIATIONS') || upper.includes('INTERESTS') || upper.includes('REFERENCES') || upper.includes('PUBLICATIONS') || upper.includes('PERSONAL INFO') || upper.includes('DATE OF BIRTH')) {
            processBlock(currentSection, currentBlock);
            currentSection = ''; // skip these sections
            currentBlock = [];
        }
        else {
            if(currentSection) currentBlock.push(line);
        }
    }
    // Process final block
    processBlock(currentSection, currentBlock);

    return parsed;
}
