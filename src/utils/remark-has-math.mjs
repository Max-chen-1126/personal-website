// Sets frontmatter.hasMath when a note contains remark-math nodes, so the note
// page loads KaTeX's stylesheet only where it is needed (see pages/notes/[...id].astro).
export default function remarkHasMath() {
  return (tree, file) => {
    let found = false;
    const walk = (node) => {
      if (found) return;
      if (node.type === 'math' || node.type === 'inlineMath') found = true;
      else node.children?.forEach(walk);
    };
    walk(tree);
    file.data.astro ??= {};
    file.data.astro.frontmatter ??= {};
    file.data.astro.frontmatter.hasMath = found;
  };
}
