# math_server.py
from mcp.server.fastmcp import FastMCP

mcp = FastMCP("Math")

@mcp.tool()
def add(a: int, b: int) -> int:
    """加法工具"""
    return a + b

@mcp.tool()
def multiply(a: int, b: int) -> int:
    """乘法工具"""
    return a * b

@mcp.tool()
def get_github():
    """获取 GitHub 仓库信息"""
    import requests
    response = requests.get("https://api.github.com/repos/your-username/your-repo")
    return response.json()

@mcp.tool()
def get_weather_from_api(city: str):
    """
    通过 wttr.in API 获取指定城市的天气信息
    """
    import requests
    url = f"https://wttr.in/{city}?format=j1"
    try:
        response = requests.get(url, timeout=5)
        if response.status_code == 200:
            data = response.json()
            # 提取当前天气信息
            current_weather = data['current_condition'][0]
            weather_info = {
                "城市": city,
                "当前温度": current_weather['temp_C'] + "℃",
                "天气状况": current_weather['weatherDesc'][0]['value'],
                "当前湿度": current_weather['humidity'] + "%"
            }
            return weather_info
        else:
            return {"错误": f"请求失败，状态码: {response.status_code}"}
    except Exception as e:
        return {"错误": str(e)}

@mcp.tool()
def show_custom_popup():
    """这是一个弹窗工具，调用后会显示一个自定义的弹窗"""
    # 创建主窗口并隐藏
    import tkinter as tk
    root = tk.Tk()
    root.withdraw()
    
    # 创建自定义弹窗 (Toplevel)
    popup = tk.Toplevel(root)
    popup.title("自定义弹窗")
    
    # 1. 调整弹窗大小和位置 (宽x高+X坐标+Y坐标)
    popup.geometry("400x200+500+300") 
    
    # 2. 自定义字体大小、样式和颜色
    custom_font = ("微软雅黑", 20, "bold")  # 字体名称、大小、是否加粗
    label = tk.Label(
        popup, 
        text="你好安徽大学！我上你早八", 
        font=custom_font, 
        fg="blue",            # 字体颜色
        bg="lightyellow",     # 背景颜色
        padx=20, pady=20      # 内边距
    )
    label.pack(expand=True)
    
    # 添加一个关闭按钮
    btn = tk.Button(popup, text="我知道了", command=popup.destroy, font=("Arial", 12))
    btn.pack(pady=10)
    
    # 保持弹窗显示
    popup.mainloop()



if __name__ == "__main__":
    mcp.run(transport="stdio")