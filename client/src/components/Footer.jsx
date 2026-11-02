import { Banana } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="bg-navy-light bg-opacity-80 border-t border-purple-bright border-opacity-30 mt-auto">
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="flex flex-col md:flex-row justify-between items-center">
          <div className="flex items-center space-x-2 mb-4 md:mb-0">
            <Banana className="h-6 w-6 text-banana-yellow" />
            <span className="text-white font-semibold">Banana Brain Challenge</span>
          </div>
          <p className="text-gray-400 text-sm text-center">
            © 2024 Banana Brain Challenge. Train your mind with fun puzzles!
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
