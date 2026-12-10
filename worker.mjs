import {api} from './api.mjs';
import ocularBank from './ocular-anatomy.json' with {type: 'json'};
import theoreticalOptometryBank from './theoretical-optometry.json' with {type: 'json'};
import siteUpdates from './site-updates.json' with {type: 'json'};

// Embedded so the subject icon ships with the Worker in a single upload.
const theoreticalOptometryIcon = 'data:image/png;base64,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';

const updateStyles = `<style>
#siteUpdates {
    margin: 14px 0 18px;
    padding: 14px 16px;
    border: 1px solid var(--line);
    border-radius: 16px;
    background: var(--purple-soft);
    text-align: left;
    overflow-wrap: anywhere;
}
#siteUpdates h2 { margin: 0 0 4px; font-size: 1rem; }
#siteUpdates time { display: block; color: var(--muted); font-size: .875rem; }
#siteUpdates ul { margin: 6px 0 0; padding-inline-start: 1.3em; }
#siteUpdates li + li { margin-top: 4px; }
#siteUpdates details { margin-top: 12px; border-top: 1px solid var(--line); padding-top: 8px; }
#siteUpdates article + article, #siteUpdates summary + article { margin-top: 10px; }
</style>`;

const htmlEntities = {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'};
const escapeHtml = text => text.replace(/[&<>"']/g, character => htmlEntities[character]);
const updateDate = new Intl.DateTimeFormat('th-TH', {dateStyle: 'medium', timeZone: 'UTC'});

function renderRelease(release) {
    const timestamp = Date.parse(release.date);
    const date = Number.isFinite(timestamp)
        ? '<time datetime="' + escapeHtml(release.date) + '">' + updateDate.format(timestamp) + '</time>'
        : '';
    const changes = release.changes.map(change => '<li>' + escapeHtml(change) + '</li>').join('');
    return '<article>' + date + '<ul>' + changes + '</ul></article>';
}

function renderUpdates(updates) {
    if (!Array.isArray(updates)) return '';
    const releases = updates.flatMap(release => {
        if (!Array.isArray(release?.changes)) return [];
        const changes = release.changes.filter(change => typeof change === 'string' && change.trim());
        return changes.length ? [{date: typeof release.date === 'string' ? release.date : '', changes}] : [];
    });
    if (!releases.length) return '';

    const [latest, ...earlier] = releases;
    const history = earlier.length
        ? '<details><summary>ดูอัปเดตก่อนหน้า</summary>' + earlier.map(renderRelease).join('') + '</details>'
        : '';
    return '<section id="siteUpdates" aria-labelledby="siteUpdatesTitle">'
        + '<h2 id="siteUpdatesTitle">อัปเดตล่าสุด</h2>' + renderRelease(latest) + history + '</section>';
}

const updatesSection = renderUpdates(siteUpdates);

function questionData(bank) {
    // The quiz renderer reserves chapter for Pathology metadata.
    return JSON.stringify(bank.map(({id, q, options, answer, why}) => ({id, q, options, answer, why})))
        .replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
}

const connectSubjectBanks = `<script>
(() => {
    if (typeof OCULAR_ANATOMY === 'undefined' || typeof openSubject !== 'function'
        || typeof showSubjects !== 'function') return;

    OCULAR_ANATOMY.questions = ${questionData(ocularBank)};
    const theoreticalOptometry = {
        id: 'theoretical-optometry',
        name: 'Theoretical Optometry',
        questions: ${questionData(theoreticalOptometryBank)},
    };
    const optometryIcon = '${theoreticalOptometryIcon}';
    const sharedSubjects = [OCULAR_ANATOMY, theoreticalOptometry];

    const questionKey = question => question.q.normalize('NFC').trim().replace(/\\s+/g, ' ').toLowerCase();
    const withSharedQuestions = item => {
        const shared = sharedSubjects.find(entry => normalizedName(entry.name) === normalizedName(item.name));
        if (!shared || shared === item || !shared.questions.length) return item;
        const imported = new Set(item.questions.map(questionKey));
        const additions = shared.questions.filter(question => !imported.has(questionKey(question)));
        // Keep imported subject and question IDs for history and unfinished quizzes.
        return {...item, questions: [...item.questions, ...additions]};
    };

    const questionCount = ({questions}) => questions.length ? questions.length + ' ข้อ' : 'ยังไม่มีข้อสอบ';
    const originalOpenSubject = openSubject;
    openSubject = item => originalOpenSubject(withSharedQuestions(item));

    const originalShowSubjects = showSubjects;
    showSubjects = () => {
        originalShowSubjects();
        const list = $('subjectList');
        const importedSubjects = customSubjects();
        for (const shared of sharedSubjects) {
            const name = normalizedName(shared.name);
            const imported = importedSubjects.find(item => normalizedName(item.name) === name);
            if (imported) {
                const button = [...list.querySelectorAll('.subject-button')]
                    .find(entry => normalizedName(entry.querySelector('strong')?.textContent ?? '') === name);
                const count = button?.querySelector('small');
                if (count) count.textContent = questionCount(withSharedQuestions(imported));
                if (shared === theoreticalOptometry) {
                    const icon = button?.querySelector('.subject-icon');
                    if (icon) icon.src = optometryIcon;
                }
            } else if (shared === theoreticalOptometry) {
                const button = node('button', '', 'subject-button');
                const icon = document.createElement('img');
                icon.className = 'subject-icon';
                icon.src = optometryIcon;
                icon.alt = '';
                icon.width = 44;
                icon.height = 44;
                const copy = node('span', '', 'subject-button-copy');
                copy.append(node('strong', shared.name), node('small', questionCount(shared)));
                if (profileProgress(shared.id)?.activeRound) copy.append(node('small', 'มีรอบที่ทำค้างไว้'));
                button.append(icon, copy);
                button.onclick = () => openSubject(shared);
                list.append(button);
            }
        }
    };
    $('subjectsBtn').onclick = showSubjects;
})();
</script>`;

export default {
    async fetch(request, env) {
        const {pathname} = new URL(request.url);
        if (pathname.startsWith('/api/')) return api(request, env, pathname);

        const response = await env.ASSETS.fetch(request);
        if (request.method !== 'GET' || !response.ok || !(pathname === '/' || pathname === '/index.html')
            || !response.headers.get('Content-Type')?.includes('text/html')) return response;

        const rewriter = new HTMLRewriter().on('body', {
            element(body) {
                body.append(connectSubjectBanks, {html: true});
            },
        });
        if (updatesSection) {
            rewriter.on('head', {
                element(head) { head.append(updateStyles, {html: true}); },
            }).on('#subjectList', {
                element(list) { list.before(updatesSection, {html: true}); },
            });
        }
        return rewriter.transform(response);
    },
};
