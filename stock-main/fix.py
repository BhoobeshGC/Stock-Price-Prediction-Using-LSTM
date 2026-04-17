import re
with open('app/page.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# Replace the array of objects entirely using a regex that captures the structure without relying on exact string matches of the emojis
content = re.sub(
    r'\{\s*key:\s*\'low\'[^\}]+\},',
    r"{ key: 'low', label: 'Low Risk', color: '#10B981' },",
    content
)
content = re.sub(
    r'\{\s*key:\s*\'medium\'[^\}]+\},',
    r"{ key: 'medium', label: 'Medium Risk', color: '#3B82F6' },",
    content
)
content = re.sub(
    r'\{\s*key:\s*\'high\'[^\}]+\},',
    r"{ key: 'high', label: 'High Risk', color: '#F59E0B' },",
    content
)

# Remove the icon rendering div
content = re.sub(r'<div className="text-lg mb-1">\{r\.icon\}</div>\s*', '', content)
# Remove the desc rendering div
content = re.sub(r'<div className=\{`text-\[10px\] mt-0\.5 [^\}]+\}>\{r\.desc\}</div>\s*', '', content)
# Change text-left to text-center for the buttons
content = content.replace('p-3 rounded-xl text-left transition-all', 'p-3 rounded-xl text-center flex items-center justify-center transition-all')

with open('app/page.tsx', 'w', encoding='utf-8') as f:
    f.write(content)

print("Replacement successful")
