import JSZip from 'jszip';
import { FileMap, FileNode } from '@/schemas/problem.schema';

export async function createZip({
  files,
  fileStructure,
}: {
  files: FileMap;
  fileStructure: FileNode;
}) {
  const zip = new JSZip();

  function createStructure(node: FileNode, currentZip: JSZip) {
    if (node.type === 'file') {
      const fileContent = files[node.id];
      if (fileContent) {
        currentZip.file(node.name, fileContent);
      }
    } else if (node.type === 'folder' && node.children) {
      const folder = currentZip.folder(node.name);
      if (folder) {
        node.children.forEach((child) => createStructure(child, folder));
      }
    }
  }

  if (fileStructure.children) {
    fileStructure.children.forEach((child) => createStructure(child, zip));
  }

  return await zip.generateAsync({
    type: 'base64',
    compression: 'DEFLATE',
    compressionOptions: {
      level: 6,
    },
  });
}
