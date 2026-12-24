"""Bounded upload buffers and polling for operations beyond CC's page timeout."""

import asyncio
import secrets
import tempfile
import threading
import time

from fastapi import HTTPException

from .upload.upload_session import MAX_UPLOAD_CONTENT_BYTES


class Uploads:
    def __init__(self):
        self.files = {}
        self.lock = threading.RLock()

    def close(self, *, expired_only=False):
        with self.lock:
            for key, (updated, stream) in list(self.files.items()):
                if not expired_only or time.monotonic() - updated > 900:
                    self.files.pop(key)
                    stream.close()

    def append(self, key, offset, data):
        with self.lock:
            self.close(expired_only=True)
            if not data or len(data) > 512 * 1024 or type(offset) is not int:
                raise HTTPException(400, "上传分片无效")
            if not key and offset == 0:
                if len(self.files) >= 256:
                    raise HTTPException(429, "上传文件过多，请稍后再试")
                key = secrets.token_hex(16)
                stream = tempfile.TemporaryFile()  # noqa: SIM115 - closed on consume, expiry or shutdown
            else:
                if key not in self.files:
                    raise HTTPException(410, "上传已过期，请重新上传")
                _, stream = self.files[key]
            if offset != stream.tell():
                raise HTTPException(409, "上传分片顺序错误")
            if (
                sum(f.tell() for _, f in self.files.values()) + len(data)
                > MAX_UPLOAD_CONTENT_BYTES * 3
            ):
                if key not in self.files:
                    stream.close()
                raise HTTPException(413, "上传缓存已满")
            if offset + len(data) > MAX_UPLOAD_CONTENT_BYTES:
                raise HTTPException(413, "上传文件过大")
            stream.write(data)
            self.files[key] = (time.monotonic(), stream)
            return {"success": True, "data": {"upload": key, "offset": stream.tell()}}

    def take(self, key, size):
        with self.lock:
            if key not in self.files:
                raise HTTPException(410, "上传已失效，请重新选择文件")
            _, stream = self.files.pop(key)
            with stream:
                if stream.tell() != size:
                    raise HTTPException(400, "上传文件不完整")
                stream.seek(0)
                return stream.read()


class Operations:
    """Owned by the CC worker loop. Only the initiating admin can poll a result."""

    def __init__(self):
        self.tasks = {}

    def prune(self):
        for key, (_, task, created) in list(self.tasks.items()):
            if task.done() and time.monotonic() - created > 3600:
                self.tasks.pop(key)

    async def start(self, owner, operation):
        self.prune()
        if sum(not task.done() for _, task, _ in self.tasks.values()) >= 16:
            return {"success": False, "message": "并发任务过多，请稍后重试"}
        key = secrets.token_hex(16)
        task = asyncio.create_task(operation())
        self.tasks[key] = (owner, task, time.monotonic())
        await asyncio.wait([task], timeout=8)
        return self.poll(owner, key)

    def poll(self, owner, key):
        record = self.tasks.get(key)
        if not record or record[0] != owner:
            return {"success": False, "message": "任务已过期，请刷新并检查字幕文件"}
        task = record[1]
        if not task.done():
            return {"success": True, "pending_operation": key}
        self.tasks.pop(key)
        return task.result()
