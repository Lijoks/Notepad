import React, { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus, vs } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { 
  Plus, Trash2, Heading, Bold, Italic, 
  Strikethrough, Link, Quote, Code, 
  Image, List, ListOrdered, CheckSquare, Download,
  Sun, Moon
} from 'lucide-react';

export default function MarkdownEditor() {
  // Load notes from localStorage, or use default
  const [notes, setNotes] = useState(() => {
    const saved = localStorage.getItem('notes');
    if (saved) return JSON.parse(saved);
    return [{
      id: '1',
      content: '# Enter title here',
    }];
  });
  
  const [activeNoteId, setActiveNoteId] = useState(() => {
    const savedId = localStorage.getItem('activeNoteId');
    if (savedId && notes.some(n => n.id === savedId)) return savedId;
    return notes[0]?.id || '';
  });
  
  const [activeTab, setActiveTab] = useState('write'); 
  const [darkMode, setDarkMode] = useState(() => {
    const savedTheme = localStorage.getItem('theme');
    return savedTheme === 'dark' || (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches);
  });
  
  const textareaRef = useRef(null);

  // Persist notes & active note
  useEffect(() => {
    localStorage.setItem('notes', JSON.stringify(notes));
  }, [notes]);
  
  useEffect(() => {
    localStorage.setItem('activeNoteId', activeNoteId);
  }, [activeNoteId]);
  
  // Apply dark mode class to html element
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  const activeNote = notes.find(note => note.id === activeNoteId) || notes[0];

  const getNoteTitle = (content) => {
    const firstLine = content.split('\n')[0];
    return firstLine.replace(/^#+\s*/, '').trim() || 'Untitled Note';
  };

  const createNewNote = () => {
    const newNote = {
      id: Date.now().toString(),
      content: '# Enter title here',
    };
    setNotes([newNote, ...notes]);
    setActiveNoteId(newNote.id);
    setActiveTab('write');
  };

  const deleteNote = (id, e) => {
    e.stopPropagation();
    if (!confirm('Delete this note permanently?')) return;
    const remaining = notes.filter(note => note.id !== id);
    setNotes(remaining);
    if (activeNoteId === id && remaining.length > 0) {
      setActiveNoteId(remaining[0].id);
    }
  };

  const updateContent = (newContent) => {
    setNotes(notes.map(note => 
      note.id === activeNoteId ? { ...note, content: newContent } : note
    ));
  };

  // Insert markdown at cursor position
  const insertMarkdown = (before, after = '') => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    const selected = text.substring(start, end);
    const replacement = before + (selected || 'text') + after;
    const newContent = text.substring(0, start) + replacement + text.substring(end);
    updateContent(newContent);
    // Restore focus and selection after state update
    setTimeout(() => {
      textarea.focus();
      const newCursorPos = start + before.length + (selected || 'text').length;
      textarea.setSelectionRange(newCursorPos, newCursorPos);
    }, 0);
  };

  const downloadReadme = () => {
    const blob = new Blob([activeNote.content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'README.md';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const toggleDarkMode = () => setDarkMode(prev => !prev);

  // Syntax highlighting for code blocks
  const MarkdownComponents = {
    code({ node, inline, className, children, ...props }) {
      const match = /language-(\w+)/.exec(className || '');
      return !inline && match ? (
        <SyntaxHighlighter
          style={darkMode ? vscDarkPlus : vs}
          language={match[1]}
          PreTag="div"
          {...props}
        >
          {String(children).replace(/\n$/, '')}
        </SyntaxHighlighter>
      ) : (
        <code className={className} {...props}>{children}</code>
      );
    }
  };

  return (
    <div className="flex h-screen w-screen bg-slate-50 dark:bg-slate-900 font-sans antialiased overflow-hidden">
      
      {/* SIDEBAR */}
      <div className="w-64 bg-[#f3f6fc] dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 flex flex-col justify-between">
        <div>
          <div className="p-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
            <h1 className="text-xl font-bold tracking-wider text-slate-800 dark:text-white">NOTES</h1>
            <div className="flex gap-2">
              <button onClick={toggleDarkMode} className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full transition-colors">
                {darkMode ? <Sun size={18} /> : <Moon size={18} />}
              </button>
              <button onClick={createNewNote} className="p-1.5 bg-[#3b82f6] text-white rounded-full hover:bg-blue-600 transition-colors">
                <Plus size={18} />
              </button>
            </div>
          </div>

          <div className="overflow-y-auto max-h-[calc(100vh-140px)]">
            {notes.length === 0 ? (
              <p className="text-sm text-slate-400 dark:text-slate-500 p-4 text-center">No notes. Click + to add.</p>
            ) : (
              notes.map((note) => {
                const isActive = note.id === activeNoteId;
                return (
                  <div
                    key={note.id}
                    onClick={() => { setActiveNoteId(note.id); setActiveTab('write'); }}
                    className={`flex items-center justify-between px-4 py-3 cursor-pointer border-b border-slate-100 dark:border-slate-700 transition-colors group
                      ${isActive ? 'bg-[#3b82f6] text-white' : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'}`}
                  >
                    <span className="truncate pr-2 text-sm">{getNoteTitle(note.content)}</span>
                    <button
                      onClick={(e) => deleteNote(note.id, e)}
                      className={`opacity-0 group-hover:opacity-100 p-1 rounded transition-opacity
                        ${isActive ? 'text-white hover:bg-blue-700' : 'text-slate-400 hover:text-red-500 dark:hover:text-red-400'}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {notes.length > 0 && (
          <div className="p-3 border-t border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
            <button
              onClick={downloadReadme}
              className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm py-2 px-3 rounded font-medium transition-colors shadow-sm"
            >
              <Download size={16} /> Export README.md
            </button>
          </div>
        )}
      </div>

      {/* MAIN AREA */}
      <div className="flex-1 flex flex-col bg-white dark:bg-slate-900">
        {notes.length === 0 ? (
          <div className="flex-1 flex items-center justify-center text-slate-400 dark:text-slate-500">
            <p className="text-lg">Select or create a note to start writing</p>
          </div>
        ) : (
          <>
            {/* Toolbar */}
            <div className="flex items-center justify-between px-6 py-2 bg-[#f8fafc] dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 select-none">
              <div className="flex items-center gap-4">
                <div className="flex border border-slate-200 dark:border-slate-600 rounded overflow-hidden text-sm font-medium bg-white dark:bg-slate-700">
                  <button
                    onClick={() => setActiveTab('write')}
                    className={`px-4 py-1.5 transition-colors ${activeTab === 'write' ? 'bg-[#3b82f6] text-white' : 'text-slate-600 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-600'}`}
                  >
                    Write
                  </button>
                  <button
                    onClick={() => setActiveTab('preview')}
                    className={`px-4 py-1.5 transition-colors ${activeTab === 'preview' ? 'bg-[#3b82f6] text-white' : 'text-slate-600 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-600'}`}
                  >
                    Preview
                  </button>
                </div>

                <div className="h-6 w-px bg-slate-200 dark:bg-slate-600" />

                <div className="flex items-center gap-1">
                  <button onClick={() => insertMarkdown('# ', '')} className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded" title="Heading"><Heading size={16} /></button>
                  <button onClick={() => insertMarkdown('**', '**')} className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded" title="Bold"><Bold size={16} /></button>
                  <button onClick={() => insertMarkdown('*', '*')} className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded" title="Italic"><Italic size={16} /></button>
                  <button onClick={() => insertMarkdown('~~', '~~')} className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded" title="Strikethrough"><Strikethrough size={16} /></button>
                  
                  <div className="h-4 w-px bg-slate-200 dark:bg-slate-600 mx-1" />
                  
                  <button onClick={() => insertMarkdown('[', '](url)')} className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded" title="Link"><Link size={16} /></button>
                  <button onClick={() => insertMarkdown('> ', '')} className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded" title="Blockquote"><Quote size={16} /></button>
                  <button onClick={() => insertMarkdown('```\n', '\n```')} className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded" title="Code Block"><Code size={16} /></button>
                  <button onClick={() => insertMarkdown('![alt text](', ')')} className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded" title="Image"><Image size={16} /></button>
                  
                  <div className="h-4 w-px bg-slate-200 dark:bg-slate-600 mx-1" />
                  
                  <button onClick={() => insertMarkdown('- ', '')} className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded" title="Bullet List"><List size={16} /></button>
                  <button onClick={() => insertMarkdown('1. ', '')} className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded" title="Numbered List"><ListOrdered size={16} /></button>
                  <button onClick={() => insertMarkdown('- [ ] ', '')} className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded" title="Task List"><CheckSquare size={16} /></button>
                </div>
              </div>
            </div>

            {/* Editor / Preview */}
            <div className="flex-1 overflow-auto">
              {activeTab === 'write' ? (
                <textarea
                  ref={textareaRef}
                  value={activeNote.content}
                  onChange={(e) => updateContent(e.target.value)}
                  className="w-full h-full p-6 font-mono text-sm bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none resize-none"
                  placeholder="Write your note here..."
                />
              ) : (
                <div className="prose prose-slate dark:prose-invert max-w-none p-6">
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    components={MarkdownComponents}
                  >
                    {activeNote.content}
                  </ReactMarkdown>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}