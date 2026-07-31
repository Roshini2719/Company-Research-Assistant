exports.toMarkdown = (plan, sections) => {
    let md = `# Account Plan — ${plan.company_name}\n\n`;
    md += `- **Industry:** ${plan.industry || "—"}\n`;
    md += `- **Status:** ${plan.status}\n`;
    md += `- **Owner:** ${plan.owner_name || "System"}\n\n`;
    md += `---\n\n`;

    for (const s of sections) {
        md += `## ${s.title}\n\n`;
        md += `\`\`\`json\n${JSON.stringify(s.content, null, 2)}\n\`\`\``;
        md += `\n\n`;
    }
    return md;
};

exports.toJson = (plan, sections) => {
    return {
        company: plan.company_name,
        industry: plan.industry,
        status: plan.status,
        owner: plan.owner_name,
        sections: sections.reduce((acc, s) => {
            acc[s.section_key] = {
                title: s.title,
                content: s.content,
                sources: s.sources
            };
            return acc;
        }, {})
    };
};
