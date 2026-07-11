from typing import TypedDict,List,Sequence,Annotated
from langgraph.graph import StateGraph,START,END
import random
from dotenv import load_dotenv
import os
from langchain_core.messages import HumanMessage,AIMessage,SystemMessage
from langgraph.prebuilt import ToolNode

load_dotenv()
# DASHSCOPE_API_KEY=os.getenv("ZHIPUAI_API_KEY")
# if not DASHSCOPE_API_KEY:
#     raise ValueError("Not find key")

# os.environ["DASHSCOPE_API_KEY"] = DASHSCOPE_API_KEY

from langchain_community.chat_models import ChatZhipuAI
from langchain_core.tools import tool   
from langgraph.graph.message import add_messages

class AgentState(TypedDict):
    messages:Annotated[Sequence[HumanMessage],add_messages]


@tool
def add(a:int ,b:int)->int:
    """This is an addition function, it can add two numbers together."""
    return a+b



tools = [add]
llm = ChatZhipuAI(model="glm-4-flash").bind_tools(tools)

def model_call(state:AgentState)->AIMessage:
    system_message = SystemMessage(content="You are a helpful assistant. Please answer my query with your best ability.")
    response = llm.invoke([system_message] + state["messages"])
    return {"messages":[response]}

def should_continue(state:AgentState)->bool:
    # 这里我们简单地随机决定是否继续对话，实际应用中可以根据具体的逻辑来判断
    messages = state["messages"]
    last_message = messages[-1] 
    if not last_message.tool_calls:
        return "end"
    else:
        return "continue"

graph = StateGraph(AgentState)
graph.add_node("our_agent", model_call)
graph.set_entry_point("our_agent")

tool_node=ToolNode(tools=tools)
graph.add_node("tools", tool_node)
graph.add_edge("tools", "our_agent")

graph.add_conditional_edges(
    "our_agent",
    should_continue,
    {
        "continue": "tools",
        "end": END
    }
)
from langgraph.checkpoint.memory import MemorySaver
memory = MemorySaver()
app = graph.compile(checkpointer=memory)

graph = app.get_graph()
with open("agent_flow.png", "wb") as f:
    f.write(graph.draw_mermaid_png())



def print_stream(stream):
    for s in stream:
        message=s["messages"][-1]
        if isinstance(message,tuple):
            print(message)
        else:
            message.pretty_print()

inputs = {"messages":[("user","Add 3 + 4.Add 44+834")]}
print_stream(app.stream(inputs,stream_mode="values"))
# with open("logging.txt","w") as f:
#     f.write("YOur Conversation History:\n")
    
#     for message in history:
#         if isinstance(message,HumanMessage):
#             f.write(f"User: {message.content}\n")
#         elif isinstance(message,AIMessage):
#             f.write(f"AI: {message.content}\n")
#     f.write("End of Conversation\n")

# print("Conversation history saved to logging.txt")

