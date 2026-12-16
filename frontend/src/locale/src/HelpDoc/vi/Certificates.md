## Trợ giúp về chứng chỉ

Chứng chỉ Let's Encrypt được yêu cầu và gia hạn bởi mô-đun ACME tích hợp sẵn của Angie. Chứng chỉ luôn dùng khóa ECDSA P-384 và được tự động gia hạn khoảng 30 ngày trước khi hết hạn.

### Chứng chỉ HTTP

Chứng chỉ xác thực qua HTTP nghĩa là máy chủ của Let's Encrypt sẽ truy cập vào tên miền của bạn qua HTTP (không phải HTTPS!) trên cổng 80. Nếu kiểm tra thành công, chứng chỉ sẽ được cấp. Angie tự trả lời các yêu cầu này.

Với phương thức này, tên miền của bạn phải trỏ về máy chủ này và cổng 80 phải truy cập được từ internet.
Bạn không cần tạo _máy chủ proxy_ trước, và các máy chủ bắt buộc HTTPS vẫn hoạt động bình thường.

Phương thức này _không hỗ trợ_ tên miền wildcard (ví dụ `*.example.com`).

### Chứng chỉ DNS

Chứng chỉ xác thực qua DNS được xác nhận bởi máy chủ DNS tích hợp sẵn của Angie, nên không cần tài khoản hay khóa API của nhà cung cấp DNS.
Hãy ủy quyền tên miền con `_acme-challenge` của mỗi tên miền cho máy chủ này bằng bản ghi NS và đảm bảo cổng UDP 53 của máy chủ này truy cập được từ internet.

Bạn không cần tạo _máy chủ proxy_ trước khi yêu cầu loại chứng chỉ này, cũng không cần cấu hình _máy chủ proxy_ cho truy cập HTTP.

Phương thức này _có hỗ trợ_ tên miền wildcard.

### Chứng chỉ tùy chỉnh

Dùng tùy chọn này để tải lên chứng chỉ SSL của riêng bạn, do tổ chức cấp chứng chỉ (CA) của bạn cung cấp.
