import {api} from './api.mjs';
import ocularBank from './ocular-anatomy.json' with {type: 'json'};

// The current quiz renderer uses "chapter" for Pathology-only metadata.
const questionData = JSON.stringify(ocularBank.map(({id, q, options, answer, why}) => ({
    id, q, options, answer, why,
}))).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

const connectOcularBank = `<script>
(() => {
    if (typeof OCULAR_ANATOMY === 'undefined' || typeof openSubject !== 'function'
        || typeof showSubjects !== 'function') return;

    const sharedQuestions = ${questionData};
    OCULAR_ANATOMY.questions = sharedQuestions;

    const key = question => question.q.normalize('NFC').trim().replace(/\\s+/g, ' ').toLowerCase();
    const isOcular = item => normalizedName(item.name) === 'ocular anatomy';
    const withSharedQuestions = item => {
        if (item === OCULAR_ANATOMY) return item;
        const imported = new Set(item.questions.map(key));
        const additions = sharedQuestions.filter(question => !imported.has(key(question)));
        // Preserve the user's subject ID and imported question IDs for resume and scores.
        return {...item, questions: [...item.questions, ...additions]};
    };

    const originalOpenSubject = openSubject;
    openSubject = item => originalOpenSubject(isOcular(item) ? withSharedQuestions(item) : item);

    const originalShowSubjects = showSubjects;
    showSubjects = () => {
        originalShowSubjects();
        const imported = customSubjects().find(isOcular);
        if (!imported) return;
        const button = [...$('subjectList').querySelectorAll('.subject-button')]
            .find(entry => normalizedName(entry.querySelector('strong')?.textContent ?? '') === 'ocular anatomy');
        const count = button?.querySelector('small');
        if (count) count.textContent = withSharedQuestions(imported).questions.length + ' ข้อ';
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

        return new HTMLRewriter().on('body', {
            element(body) {
                body.append(connectOcularBank, {html: true});
            },
        }).transform(response);
    },
};
