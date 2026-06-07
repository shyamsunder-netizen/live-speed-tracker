import { Github, Linkedin } from "lucide-react";

export default function Footer() {
  return (
    <footer className="mt-8 pt-6 pb-2 border-t border-border/50 flex flex-col items-center justify-center gap-2">
      <div className="text-xs text-muted-foreground text-center">
        <p>© 2026 Live Speed Tracker</p>
        <p>Developed by Shyam Sunder</p>
      </div>
      <div className="flex gap-4 mt-2">
        <a href="https://github.com/" target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-primary transition-colors">
          <Github size={16} />
        </a>
        <a href="https://linkedin.com/" target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-primary transition-colors">
          <Linkedin size={16} />
        </a>
      </div>
    </footer>
  );
}
