export const imageUrl = (id: string) => `/api/public/image/${id}`;

export async function post<T>(path: string, body: object): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/${path}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("Không kết nối được máy chủ. Vui lòng thử lại.");
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new Error(
      data.error ||
        (response.status === 401
          ? "Phiên đăng nhập đã hết. Vui lòng đăng nhập lại."
          : response.status === 403
            ? "Tài khoản không có quyền thực hiện việc này."
            : "Máy chủ từ chối yêu cầu. Vui lòng thử lại."),
    );
  return data as T;
}

export const imageRules = "Chỉ nhận ảnh JPEG, PNG hoặc WebP, tối đa 5 MB.";
export async function uploadImage(file: File): Promise<string> {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    !file.size ||
    file.size > 5 * 1024 * 1024
  )
    throw new Error(imageRules);
  const url = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Không đọc được tệp ảnh."));
    reader.readAsDataURL(file);
  });
  const { id } = await post<{ id: string }>("images", {
    data: url.slice(url.indexOf(",") + 1),
  });
  return id;
}
