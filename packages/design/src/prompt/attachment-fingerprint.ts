import { sha256 } from "@noble/hashes/sha256";
import { bytesToHex } from "@noble/hashes/utils";

/** 附件可能很大。逐块读原文件，供托盘比较，上传端仍自行按实际写入的字节计算哈希。 */
export async function attachmentFingerprint(file: File, signal: AbortSignal): Promise<string> {
  const hash = sha256.create();
  const chunkSize = 1024 * 1024;
  try {
    for (let offset = 0; offset < file.size; offset += chunkSize) {
      signal.throwIfAborted();
      hash.update(new Uint8Array(await file.slice(offset, offset + chunkSize).arrayBuffer()));
    }
    signal.throwIfAborted();
    return bytesToHex(hash.digest());
  } finally {
    hash.destroy();
  }
}
