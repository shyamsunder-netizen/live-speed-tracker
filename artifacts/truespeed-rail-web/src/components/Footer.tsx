export default function Footer() {
  return (
    <footer className="mt-8 pt-5 pb-2 border-t border-border/40 w-full">
      <div className="flex flex-col items-center justify-center gap-1 text-center">
        <p className="text-xs text-muted-foreground">© 2026 Live Speed Tracker</p>
        <p className="text-xs text-muted-foreground">Developed by Shyam Sunder</p>
        <p className="text-xs text-muted-foreground mt-1">
          <a
            href="https://github.com/shyamsunder-netizen"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[#00D4FF] transition-colors duration-200"
          >
            GitHub
          </a>
          {" | "}
          <a
            href="https://www.linkedin.com/in/ceelasagaram-shyam-sunder-b39842247"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[#00D4FF] transition-colors duration-200"
          >
            LinkedIn
          </a>
        </p>
      </div>
    </footer>
  );
}
