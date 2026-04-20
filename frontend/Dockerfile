# Pure static files — no Node/npm build needed!
# Just serve the HTML/CSS/JS with Nginx
FROM nginx:alpine
COPY . /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
