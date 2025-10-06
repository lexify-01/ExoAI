import { User, Bot, ExternalLink } from 'lucide-react';
import type { ChatMessageType } from '../types';

interface ChatMessageProps {
  message: ChatMessageType;
}

export default function ChatMessage({ message }: ChatMessageProps) {
  const isUser = message.role === 'user';

  const formatContent = (content: string) => {
    const lines = content.split('\n');
    const elements: JSX.Element[] = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];

      if (line.includes(' | ') && i + 1 < lines.length && lines[i + 1].includes('---')) {
        const tableLines: string[] = [];
        tableLines.push(line);
        i++;
        tableLines.push(lines[i]);
        i++;

        while (i < lines.length && lines[i].includes(' | ')) {
          tableLines.push(lines[i]);
          i++;
        }

        const headers = tableLines[0].split(' | ').map(h => h.trim());
        const rows = tableLines.slice(2).map(row =>
          row.split(' | ').map(cell => cell.trim())
        );

        const statusColIdx = headers.findIndex(h => h.toLowerCase().includes('status'));
        const missionColIdx = headers.findIndex(h => h.toLowerCase().includes('mission'));

        elements.push(
          <div key={`table-${i}`} className="overflow-x-auto mt-4 mb-4 -mx-4 px-4">
            <table className="min-w-full text-sm border-collapse bg-white rounded-lg shadow-sm">
              <thead>
                <tr className="border-b-2 border-slate-300 bg-gradient-to-r from-slate-50 to-slate-100">
                  {headers.map((header, idx) => (
                    <th
                      key={idx}
                      className="text-left py-3 px-4 font-semibold text-slate-700 first:rounded-tl-lg last:rounded-tr-lg"
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, rowIdx) => (
                  <tr
                    key={rowIdx}
                    className={`border-b border-slate-100 hover:bg-blue-50 transition-colors ${
                      rowIdx === rows.length - 1 ? 'last:border-0' : ''
                    }`}
                  >
                    {row.map((cell, cellIdx) => {
                      if (cellIdx === statusColIdx) {
                        const status = cell.toUpperCase();
                        const statusClass =
                          status === 'CONFIRMED' ? 'bg-emerald-100 text-emerald-700 border-emerald-200' :
                          status === 'CANDIDATE' ? 'bg-amber-100 text-amber-700 border-amber-200' :
                          status.includes('FALSE') || status.includes('POSITIVE') ? 'bg-red-100 text-red-700 border-red-200' :
                          'bg-slate-100 text-slate-700 border-slate-200';

                        return (
                          <td key={cellIdx} className="py-3 px-4">
                            <span className={`px-2.5 py-1 rounded-md text-xs font-semibold border ${statusClass}`}>
                              {cell}
                            </span>
                          </td>
                        );
                      }

                      if (cellIdx === missionColIdx) {
                        const mission = cell;
                        const missionClass =
                          mission === 'Kepler' ? 'bg-violet-100 text-violet-700 border-violet-200' :
                          mission === 'TESS' ? 'bg-cyan-100 text-cyan-700 border-cyan-200' :
                          mission === 'K2' ? 'bg-orange-100 text-orange-700 border-orange-200' :
                          'bg-slate-100 text-slate-700 border-slate-200';

                        return (
                          <td key={cellIdx} className="py-3 px-4">
                            <span className={`px-2.5 py-1 rounded-md text-xs font-semibold border ${missionClass}`}>
                              {cell}
                            </span>
                          </td>
                        );
                      }

                      return (
                        <td
                          key={cellIdx}
                          className={`py-3 px-4 ${
                            cellIdx === 0 ? 'font-medium text-slate-800' : 'text-slate-600'
                          }`}
                        >
                          {cell}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            {rows.length >= 50 && (
              <div className="mt-3 text-center text-xs text-slate-500 italic">
                Showing {rows.length} planets
              </div>
            )}
          </div>
        );
        continue;
      }

      if (line.startsWith('- ')) {
        elements.push(
          <li key={i} className="ml-4 list-disc">
            {line.substring(2)}
          </li>
        );
      } else {
        const parts = line.split(/(\*\*.*?\*\*)/g);
        elements.push(
          <p key={i} className={i > 0 ? 'mt-2' : ''}>
            {parts.map((part, j) => {
              if (part.startsWith('**') && part.endsWith('**')) {
                return <strong key={j}>{part.slice(2, -2)}</strong>;
              }
              return part;
            })}
          </p>
        );
      }
      i++;
    }

    return elements;
  };

  return (
    <div className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}>
      {!isUser && (
        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/50">
          <Bot className="w-5 h-5 text-white" />
        </div>
      )}

      <div className={`flex flex-col max-w-[80%] ${isUser ? 'items-end' : 'items-start'}`}>
        <div
          className={`px-4 py-3 rounded-2xl ${
            isUser
              ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-lg shadow-blue-500/30'
              : 'bg-slate-800/70 backdrop-blur-sm text-slate-100 border border-slate-700/50'
          }`}
        >
          <div className="space-y-1">{formatContent(message.content)}</div>
        </div>

        {message.metadata && !isUser && (
          <div className="mt-2 space-y-2">
            {message.metadata.tool && (
              <div className="text-xs text-slate-500 flex items-center gap-1">
                <span className="font-medium">Tool:</span>
                <span className="px-2 py-0.5 bg-slate-200 rounded">
                  {message.metadata.tool}
                </span>
              </div>
            )}

            {message.metadata.citations && message.metadata.citations.length > 0 && (
              <div className="text-xs text-slate-600 space-y-1">
                <span className="font-medium">Sources:</span>
                {message.metadata.citations.map((citation, idx) => (
                  <div key={idx} className="flex items-center gap-1 text-slate-500">
                    <ExternalLink className="w-3 h-3" />
                    <span>{citation}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <span className="text-xs text-slate-500 mt-1">
          {message.timestamp.toLocaleTimeString()}
        </span>
      </div>

      {isUser && (
        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-slate-600 to-slate-700 flex items-center justify-center border border-slate-500">
          <User className="w-5 h-5 text-slate-200" />
        </div>
      )}
    </div>
  );
}
